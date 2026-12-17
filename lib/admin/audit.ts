import "server-only"

import { createClient } from "@/lib/supabase/server"
import type { Enums } from "@/lib/database.types"

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

export async function writeAuditLog(
  supabase: SupabaseClient,
  userId: string,
  action: Enums<"audit_action">,
  entryId: string | null,
) {
  const { error } = await supabase.from("audit_log").insert({
    action,
    entry_id: entryId,
    user_id: userId,
  })

  if (error) {
    throw new Error("The change could not be recorded in the audit log.", {
      cause: error,
    })
  }
}
