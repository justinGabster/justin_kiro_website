import { SettingsForm } from "@/components/admin/SettingsForm"
import styles from "@/components/admin/Admin.module.css"
import { getAdminSettings } from "@/lib/admin/data"

export default async function SettingsAdminPage() {
  const settings = await getAdminSettings()
  const description = settings.find((setting) => setting.key === "short_description")

  return (
    <div className={styles.stack}>
      <header className={styles.pageHeader}>
        <h1>Site settings</h1>
        <p>Update the introduction displayed beneath your name.</p>
      </header>
      <SettingsForm
        initialDescription={description?.value ?? ""}
        updatedAt={description?.updated_at ?? null}
      />
    </div>
  )
}
