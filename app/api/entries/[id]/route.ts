import { writeAuditLog } from "@/lib/admin/audit"
import { requireAdminApi } from "@/lib/admin/auth"
import { revalidateEntryViews } from "@/lib/admin/cache"
import { assertSameOrigin } from "@/lib/admin/csrf"
import { errorResponse, HttpError } from "@/lib/admin/http"
import { promoteStagedEntryImage, removeEntryImage } from "@/lib/admin/images"
import {
  parseCaption,
  parseSortOrder,
  parseStagedPath,
  parseUuid,
} from "@/lib/admin/validation"

export const runtime = "nodejs"

const ENTRY_FIELDS =
  "id, section, image_url, image_path, caption, sort_order, created_at, updated_at, created_by"

type RouteParams = { params: Promise<{ id: string }> }

export async function PUT(request: Request, context: RouteParams) {
  try {
    assertSameOrigin(request)
    const { supabase, user } = await requireAdminApi()
    const id = parseUuid((await context.params).id)
    const form = await request.formData()

    const { data: existing, error: lookupError } = await supabase
      .from("entries")
      .select(ENTRY_FIELDS)
      .eq("id", id)
      .maybeSingle()

    if (lookupError) throw lookupError
    if (!existing) throw new HttpError(404, "Entry not found.")

    const caption = parseCaption(form.get("caption"))
    const sortOrder = parseSortOrder(form.get("sort_order"), existing.sort_order)
    const stagedPath = parseStagedPath(form.get("staged_path"), false)
    const uploaded = stagedPath
      ? await promoteStagedEntryImage(
          supabase,
          stagedPath,
          existing.section,
          user.id,
        )
      : null

    const { data: entry, error: updateError } = await supabase
      .from("entries")
      .update({
        caption,
        sort_order: sortOrder,
        ...(uploaded
          ? { image_path: uploaded.imagePath, image_url: uploaded.imageUrl }
          : {}),
      })
      .eq("id", id)
      .select(ENTRY_FIELDS)
      .single()

    if (updateError || !entry) {
      if (uploaded) await removeEntryImage(supabase, uploaded.imagePath)
      throw new Error("Unable to update the entry.", { cause: updateError })
    }

    try {
      await writeAuditLog(supabase, user.id, "update", entry.id)
    } catch (auditError) {
      const { error: rollbackError } = await supabase
        .from("entries")
        .update({
          caption: existing.caption,
          image_path: existing.image_path,
          image_url: existing.image_url,
          sort_order: existing.sort_order,
        })
        .eq("id", existing.id)
      if (uploaded) await removeEntryImage(supabase, uploaded.imagePath)
      if (rollbackError) console.error("Update rollback failed", rollbackError)
      throw auditError
    }

    const warning = uploaded
      ? await removeEntryImage(supabase, existing.image_path)
      : null
    revalidateEntryViews(existing.section)

    return Response.json({
      entry,
      message: warning
        ? `Entry updated. ${warning}`
        : "Entry updated successfully.",
      warning,
    })
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("FormData")) {
      return errorResponse(new HttpError(400, "A multipart form is required."))
    }
    return errorResponse(error)
  }
}

export async function DELETE(request: Request, context: RouteParams) {
  try {
    assertSameOrigin(request)
    const { supabase, user } = await requireAdminApi()
    const id = parseUuid((await context.params).id)

    const { data: existing, error: lookupError } = await supabase
      .from("entries")
      .select(ENTRY_FIELDS)
      .eq("id", id)
      .maybeSingle()

    if (lookupError) throw lookupError
    if (!existing) throw new HttpError(404, "Entry not found.")

    const { error: deleteError } = await supabase
      .from("entries")
      .delete()
      .eq("id", id)
    if (deleteError) throw deleteError

    try {
      await writeAuditLog(supabase, user.id, "delete", null)
    } catch (auditError) {
      const { error: rollbackError } = await supabase.from("entries").insert({
        caption: existing.caption,
        created_at: existing.created_at,
        created_by: existing.created_by,
        id: existing.id,
        image_path: existing.image_path,
        image_url: existing.image_url,
        section: existing.section,
        sort_order: existing.sort_order,
        updated_at: existing.updated_at,
      })
      if (rollbackError) console.error("Delete rollback failed", rollbackError)
      throw auditError
    }

    const warning = await removeEntryImage(supabase, existing.image_path)
    revalidateEntryViews(existing.section)
    return Response.json({
      message: warning
        ? `Entry deleted. ${warning}`
        : "Entry deleted successfully.",
      warning,
    })
  } catch (error) {
    return errorResponse(error)
  }
}
