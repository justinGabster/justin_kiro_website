import "server-only"

import { revalidatePath } from "next/cache"

import { SECTION_PATHS, type EntrySection } from "@/lib/admin/types"

export function revalidateEntryViews(section: EntrySection) {
  revalidatePath("/")
  revalidatePath("/admin")
  revalidatePath(SECTION_PATHS[section])
}

export function revalidateSettingViews() {
  revalidatePath("/")
  revalidatePath("/admin")
  revalidatePath("/admin/settings")
}
