import { EntryManager } from "@/components/admin/EntryManager"
import { getAdminEntries } from "@/lib/admin/data"

export default async function CertificationsAdminPage() {
  const entries = await getAdminEntries("certification")
  return (
    <EntryManager
      section="certification"
      title="Certifications"
      initialEntries={entries}
    />
  )
}
