"use client"

import { useEffect } from "react"

import styles from "@/components/admin/Admin.module.css"

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => console.error(error), [error])

  return (
    <div className={styles.card} role="alert">
      <h1>Dashboard unavailable</h1>
      <p>The dashboard could not load its data. Please try again.</p>
      <button className={styles.button} type="button" onClick={reset}>Try again</button>
    </div>
  )
}
