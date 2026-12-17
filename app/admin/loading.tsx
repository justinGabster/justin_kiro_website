import styles from "@/components/admin/Admin.module.css"

export default function AdminLoading() {
  return (
    <div className={styles.card} aria-live="polite">
      Loading dashboard…
    </div>
  )
}
