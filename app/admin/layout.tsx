import type { ReactNode } from "react"
import Link from "next/link"

import { AdminNav } from "@/components/admin/AdminNav"
import styles from "@/components/admin/Admin.module.css"
import { requireAdminPage } from "@/lib/admin/auth"

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { profile } = await requireAdminPage()

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/admin">Portfolio Admin</Link>
        <div className={styles.actions}>
          <span className={styles.identity}>{profile.email}</span>
          <Link className={styles.secondaryButton} href="/">View site</Link>
        </div>
      </header>
      <div className={styles.layout}>
        <AdminNav />
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  )
}
