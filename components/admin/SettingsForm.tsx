"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import styles from "@/components/admin/Admin.module.css"

interface SettingsResponse {
  error?: string
  message?: string
  setting?: { value: string; updated_at: string }
}

export function SettingsForm({
  initialDescription,
  updatedAt,
}: {
  initialDescription: string
  updatedAt: string | null
}) {
  const router = useRouter()
  const [description, setDescription] = useState(initialDescription)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null)

  useEffect(() => setDescription(initialDescription), [initialDescription])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setNotice(null)

    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ short_description: description }),
      })
      const payload = (await response.json().catch(() => ({}))) as SettingsResponse
      if (!response.ok) throw new Error(payload.error || "Unable to update settings.")
      if (payload.setting) setDescription(payload.setting.value)
      setNotice({ kind: "success", text: payload.message || "Settings updated." })
      router.refresh()
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Unable to update settings.",
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <form className={`${styles.card} ${styles.form}`} onSubmit={save}>
      <div className={styles.field}>
        <label htmlFor="short-description">Short description</label>
        <textarea
          className={styles.textarea}
          id="short-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          minLength={1}
          maxLength={280}
          required
        />
        <p className={styles.help}>{description.length}/280 characters</p>
      </div>
      {updatedAt ? (
        <p className={styles.meta}>Last updated {updatedAt.slice(0, 10)}</p>
      ) : null}
      {notice ? (
        <p
          className={notice.kind === "error" ? styles.error : styles.notice}
          role={notice.kind === "error" ? "alert" : "status"}
        >
          {notice.text}
        </p>
      ) : null}
      <div className={styles.actions}>
        <button className={styles.button} disabled={pending} type="submit">
          {pending ? "Saving…" : "Save description"}
        </button>
      </div>
    </form>
  )
}
