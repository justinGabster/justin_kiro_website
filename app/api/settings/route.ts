import { writeAuditLog } from "@/lib/admin/audit"
import { requireAdminApi } from "@/lib/admin/auth"
import { revalidateSettingViews } from "@/lib/admin/cache"
import { assertSameOrigin } from "@/lib/admin/csrf"
import { errorResponse, HttpError } from "@/lib/admin/http"
import { parseDescription } from "@/lib/admin/validation"
import { createClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("site_settings")
      .select("key, value, updated_at")
      .order("key")

    if (error) throw error

    return Response.json(
      {
        settings: Object.fromEntries(data.map((setting) => [setting.key, setting.value])),
      },
      { headers: { "Cache-Control": "no-store" } },
    )
  } catch (error) {
    return errorResponse(error)
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request)
    const { supabase, user } = await requireAdminApi()
    const body = (await request.json()) as Record<string, unknown>
    const value = parseDescription(body.short_description ?? body.value)

    if (body.key !== undefined && body.key !== "short_description") {
      throw new HttpError(400, "Only the short description can be updated.")
    }

    const { data: existing, error: lookupError } = await supabase
      .from("site_settings")
      .select("key, value, updated_at")
      .eq("key", "short_description")
      .maybeSingle()

    if (lookupError) throw lookupError
    if (!existing) throw new HttpError(404, "Short description setting not found.")

    const { data: setting, error: updateError } = await supabase
      .from("site_settings")
      .update({ value })
      .eq("key", "short_description")
      .select("key, value, updated_at")
      .single()

    if (updateError || !setting) {
      throw new Error("Unable to update the short description.", {
        cause: updateError,
      })
    }

    try {
      await writeAuditLog(supabase, user.id, "update", null)
    } catch (auditError) {
      const { error: rollbackError } = await supabase
        .from("site_settings")
        .update({ value: existing.value })
        .eq("key", "short_description")
      if (rollbackError) console.error("Settings rollback failed", rollbackError)
      throw auditError
    }

    revalidateSettingViews()
    return Response.json({ setting, message: "Short description updated successfully." })
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse(new HttpError(400, "A valid JSON body is required."))
    }
    return errorResponse(error)
  }
}
