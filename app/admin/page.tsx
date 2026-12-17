import Link from "next/link"

import styles from "@/components/admin/Admin.module.css"
import { getDashboardOverview } from "@/lib/admin/data"
import { SECTION_LABELS, SECTION_PATHS } from "@/lib/admin/types"

export default async function AdminOverviewPage() {
  const overview = await getDashboardOverview()
  const sections = ["project", "event", "certification"] as const

  return (
    <div className={styles.stack}>
      <header className={styles.pageHeader}>
        <h1>Dashboard</h1>
        <p>Manage the content shown on your public portfolio.</p>
      </header>

      <section className={styles.grid} aria-label="Content totals">
        {sections.map((section) => (
          <article className={styles.card} key={section}>
            <h2>{SECTION_LABELS[section]}</h2>
            <p className={styles.stat}>{overview.counts[section]}</p>
            <Link className={styles.secondaryButton} href={SECTION_PATHS[section]}>
              Manage {SECTION_LABELS[section].toLowerCase()}
            </Link>
          </article>
        ))}
      </section>

      <section className={styles.card}>
        <h2>Current short description</h2>
        <p>{overview.description || "No description is set."}</p>
        <Link className={styles.secondaryButton} href="/admin/settings">Edit settings</Link>
      </section>

      <section className={styles.card}>
        <h2>Recently updated</h2>
        {overview.recent.length ? (
          <ul className={styles.recent}>
            {overview.recent.map((entry) => (
              <li key={entry.id}>
                <strong>{SECTION_LABELS[entry.section]}</strong>
                <div>{entry.caption}</div>
                <span className={styles.meta}>{entry.updated_at.slice(0, 10)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>No entries have been published yet.</p>
        )}
      </section>
    </div>
  )
}
