import Link from "next/link"

import styles from "@/components/admin/Admin.module.css"

export default function Forbidden() {
  return (
    <main className={`${styles.shell} ${styles.forbidden}`}>
      <div className={styles.card}>
        <h1>Administrator access required</h1>
        <p className={styles.muted}>Your account cannot access the portfolio dashboard.</p>
        <div className={styles.actions}>
          <Link className={styles.secondaryButton} href="/">Return home</Link>
          <Link className={styles.button} href="/login">Use another account</Link>
        </div>
      </div>
    </main>
  )
}
