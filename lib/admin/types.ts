import type { Tables } from "@/lib/database.types"

export const ENTRY_SECTIONS = ["project", "event", "certification"] as const

export type EntrySection = (typeof ENTRY_SECTIONS)[number]
export type Entry = Tables<"entries">
export type SiteSetting = Tables<"site_settings">

export const SECTION_LABELS: Record<EntrySection, string> = {
  project: "Projects",
  event: "Events",
  certification: "Certifications",
}

export const SECTION_PATHS: Record<EntrySection, string> = {
  project: "/admin/projects",
  event: "/admin/events",
  certification: "/admin/certifications",
}

export function isEntrySection(value: unknown): value is EntrySection {
  return (
    typeof value === "string" &&
    ENTRY_SECTIONS.includes(value as EntrySection)
  )
}
