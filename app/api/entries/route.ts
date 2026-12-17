import { writeAuditLog } from "@/lib/admin/audit"
import { requireAdminApi } from "@/lib/admin/auth"
import { revalidateEntryViews } from "@/lib/admin/cache"
import { assertSameOrigin } from "@/lib/admin/csrf"
import { errorResponse, HttpError } from "@/lib/admin/http"
import { promoteStagedEntryImage, removeEntryImage } from "@/lib/admin/images"
import {
  parseCaption,
  parseSection,
  parseSortOrder,
  parseStagedPath,
} from "@/lib/admin/validation"
import { createClient } from "@/lib/supabase/server"

export const runtime = "nodejs"

const ENTRY_FIELDS =
  "id, section, image_url, image_path, caption, sort_order, created_at, updated_at, created_by"

export async function GET(request: Request) {
  try {
    const section = parseSection(new URL(request.url).searchParams.get("section"))
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("entries")
      .select(ENTRY_FIELDS)
      .eq("section", section)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })

    if (error) throw error

    return Response.json(
      { entries: data },
      { headers: { "Cache-Control": "no-store" } },
    )
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const { supabase, user } = await requireAdminApi()
    const form = await request.formData()
    const section = parseSection(form.get("section"))
    const caption = parseCaption(form.get("caption"))
    const sortOrder = parseSortOrder(form.get("sort_order"))
    const stagedPath = parseStagedPath(form.get("staged_path"))!

    const uploaded = await promoteStagedEntryImage(
      supabase,
      stagedPath,
      section,
      user.id,
    )
    const { data: entry, error: insertError } = await supabase
      .from("entries")
      .insert({
        caption,
        created_by: user.id,
        image_path: uploaded.imagePath,
        image_url: uploaded.imageUrl,
        section,
        sort_order: sortOrder,
      })
      .select(ENTRY_FIELDS)
      .single()

    if (insertError || !entry) {
      await removeEntryImage(supabase, uploaded.imagePath)
      throw new Error("Unable to create the entry.", { cause: insertError })
    }

    try {
      await writeAuditLog(supabase, user.id, "create", entry.id)
    } catch (auditError) {
      const { error: rollbackError } = await supabase
        .from("entries")
        .delete()
        .eq("id", entry.id)
      await removeEntryImage(supabase, uploaded.imagePath)
      if (rollbackError) console.error("Create rollback failed", rollbackError)
      throw auditError
    }

    revalidateEntryViews(section)
    return Response.json(
      { entry, message: "Entry created successfully." },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("FormData")) {
      return errorResponse(new HttpError(400, "A multipart form is required."))
    }
    return errorResponse(error)
  }
}
