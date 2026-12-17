import "server-only"

import { requireAdminPage } from "@/lib/admin/auth"
import type { EntrySection } from "@/lib/admin/types"

export async function getAdminEntries(section: EntrySection) {
  const { supabase } = await requireAdminPage()
  const { data, error } = await supabase
    .from("entries")
    .select("id, section, image_url, image_path, caption, sort_order, created_at, updated_at, created_by")
    .eq("section", section)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })

  if (error) throw new Error(`Unable to load ${section} entries.`, { cause: error })
  return data
}

export async function getAdminSettings() {
  const { supabase } = await requireAdminPage()
  const { data, error } = await supabase
    .from("site_settings")
    .select("key, value, updated_at")
    .order("key")

  if (error) throw new Error("Unable to load site settings.", { cause: error })
  return data
}

export async function getDashboardOverview() {
  const { supabase } = await requireAdminPage()
  const sections = ["project", "event", "certification"] as const

  const [counts, settingsResult, recentResult] = await Promise.all([
    Promise.all(
      sections.map(async (section) => {
        const { count, error } = await supabase
          .from("entries")
          .select("id", { count: "exact", head: true })
          .eq("section", section)
        if (error) throw error
        return [section, count ?? 0] as const
      }),
    ),
    supabase
      .from("site_settings")
      .select("key, value, updated_at")
      .eq("key", "short_description")
      .maybeSingle(),
    supabase
      .from("entries")
      .select("id, section, caption, updated_at")
      .order("updated_at", { ascending: false })
      .limit(5),
  ])

  if (settingsResult.error) throw settingsResult.error
  if (recentResult.error) throw recentResult.error

  return {
    counts: Object.fromEntries(counts) as Record<(typeof sections)[number], number>,
    description: settingsResult.data?.value ?? "",
    recent: recentResult.data,
  }
}
