import { EntryManager } from "@/components/admin/EntryManager"
import { getAdminEntries } from "@/lib/admin/data"

export default async function ProjectsAdminPage() {
  const entries = await getAdminEntries("project")
  return <EntryManager section="project" title="Projects" initialEntries={entries} />
}
