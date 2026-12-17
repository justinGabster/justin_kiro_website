import { EntryManager } from "@/components/admin/EntryManager"
import { getAdminEntries } from "@/lib/admin/data"

export default async function EventsAdminPage() {
  const entries = await getAdminEntries("event")
  return <EntryManager section="event" title="Events" initialEntries={entries} />
}
