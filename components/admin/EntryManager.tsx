"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import styles from "@/components/admin/Admin.module.css"
import type { Entry, EntrySection } from "@/lib/admin/types"
import { createClient } from "@/lib/supabase/browser"

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

function validateImage(file: File) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Image must be a JPG, PNG, or WebP file.")
  }
  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image must be 5 MB or smaller.")
  }
}

async function stageImage(file: File, section: EntrySection) {
  validateImage(file)
  const supabase = createClient()
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) {
    throw new Error("Your session expired. Log in and try again.")
  }

  const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1]
  const path = `${section}/${userData.user.id}/${crypto.randomUUID()}.${extension}`
  const { error } = await supabase.storage
    .from("uploads-staging")
    .upload(path, file, { contentType: file.type, upsert: false })

  if (error) throw new Error("Unable to upload the image. Please try again.")
  return { path, supabase }
}

interface ApiPayload {
  entry?: Entry
  error?: string
  message?: string
  warning?: string | null
}

function sortEntries(entries: Entry[]) {
  return [...entries].sort(
    (a, b) =>
      a.sort_order - b.sort_order ||
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )
}

async function readPayload(response: Response): Promise<ApiPayload> {
  const payload = (await response.json().catch(() => ({}))) as ApiPayload
  if (!response.ok) {
    throw new Error(payload.error || "The request failed. Please try again.")
  }
  return payload
}

export function EntryManager({
  section,
  title,
  initialEntries,
}: {
  section: EntrySection
  title: string
  initialEntries: Entry[]
}) {
  const router = useRouter()
  const [entries, setEntries] = useState(() => sortEntries(initialEntries))
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null)

  useEffect(() => setEntries(sortEntries(initialEntries)), [initialEntries])

  async function createEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setPending(true)
    setNotice(null)

    let staged: Awaited<ReturnType<typeof stageImage>> | null = null
    try {
      const formData = new FormData(form)
      const image = formData.get("image")
      if (!(image instanceof File)) throw new Error("An image is required.")

      staged = await stageImage(image, section)
      formData.delete("image")
      formData.set("section", section)
      formData.set("staged_path", staged.path)

      const response = await fetch("/api/entries", { method: "POST", body: formData })
      const payload = await readPayload(response)
      if (payload.entry) setEntries((current) => sortEntries([...current, payload.entry!]))
      form.reset()
      setNotice({ kind: "success", text: payload.message || "Entry created." })
      router.refresh()
    } catch (error) {
      if (staged) {
        await staged.supabase.storage.from("uploads-staging").remove([staged.path])
      }
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Unable to create entry.",
      })
    } finally {
      setPending(false)
    }
  }

  function replaceEntry(entry: Entry) {
    setEntries((current) =>
      sortEntries(current.map((item) => (item.id === entry.id ? entry : item))),
    )
  }

  function removeEntry(id: string) {
    setEntries((current) => current.filter((entry) => entry.id !== id))
  }

  return (
    <div className={styles.stack}>
      <header className={styles.pageHeader}>
        <h1>{title}</h1>
        <p>Add images and captions, then adjust their display order.</p>
      </header>

      <section className={styles.card} aria-labelledby="add-entry-heading">
        <h2 id="add-entry-heading">Add {title.slice(0, -1).toLowerCase()}</h2>
        <form className={styles.form} onSubmit={createEntry}>
          <div className={styles.field}>
            <label htmlFor={`${section}-caption`}>Caption</label>
            <textarea
              className={styles.textarea}
              id={`${section}-caption`}
              name="caption"
              minLength={1}
              maxLength={280}
              required
            />
            <p className={styles.help}>1–280 characters</p>
          </div>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label htmlFor={`${section}-image`}>Image</label>
              <input
                className={styles.input}
                id={`${section}-image`}
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
              />
              <p className={styles.help}>JPG, PNG, or WebP. Maximum 5 MB.</p>
            </div>
            <div className={styles.field}>
              <label htmlFor={`${section}-order`}>Order</label>
              <input
                className={styles.input}
                id={`${section}-order`}
                name="sort_order"
                type="number"
                step="1"
                defaultValue="0"
              />
            </div>
          </div>
          <div className={styles.actions}>
            <button className={styles.button} disabled={pending} type="submit">
              {pending ? "Uploading…" : "Add entry"}
            </button>
          </div>
        </form>
      </section>

      {notice ? (
        <p
          className={notice.kind === "error" ? styles.error : styles.notice}
          role={notice.kind === "error" ? "alert" : "status"}
        >
          {notice.text}
        </p>
      ) : null}

      <section className={styles.stack} aria-labelledby="entries-heading">
        <h2 id="entries-heading">Published entries</h2>
        {entries.length === 0 ? (
          <div className={`${styles.card} ${styles.empty}`}>No {title.toLowerCase()} yet.</div>
        ) : (
          entries.map((entry) => (
            <EntryEditor
              key={entry.id}
              entry={entry}
              onChange={replaceEntry}
              onDelete={removeEntry}
              onNotice={setNotice}
            />
          ))
        )}
      </section>
    </div>
  )
}

function EntryEditor({
  entry,
  onChange,
  onDelete,
  onNotice,
}: {
  entry: Entry
  onChange: (entry: Entry) => void
  onDelete: (id: string) => void
  onNotice: (notice: { kind: "success" | "error"; text: string }) => void
}) {
  const router = useRouter()
  const [caption, setCaption] = useState(entry.caption)
  const [sortOrder, setSortOrder] = useState(String(entry.sort_order))
  const [pendingAction, setPendingAction] = useState<"save" | "delete" | null>(null)

  useEffect(() => {
    setCaption(entry.caption)
    setSortOrder(String(entry.sort_order))
  }, [entry])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPendingAction("save")

    let staged: Awaited<ReturnType<typeof stageImage>> | null = null
    try {
      const formData = new FormData(event.currentTarget)
      const image = formData.get("image")
      if (image instanceof File && image.size > 0) {
        staged = await stageImage(image, entry.section)
        formData.set("staged_path", staged.path)
      }
      formData.delete("image")

      const response = await fetch(`/api/entries/${entry.id}`, {
        method: "PUT",
        body: formData,
      })
      const payload = await readPayload(response)
      if (payload.entry) onChange(payload.entry)
      onNotice({ kind: "success", text: payload.message || "Entry updated." })
      router.refresh()
    } catch (error) {
      if (staged) {
        await staged.supabase.storage.from("uploads-staging").remove([staged.path])
      }
      onNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Unable to update entry.",
      })
    } finally {
      setPendingAction(null)
    }
  }

  async function deleteEntry() {
    if (!window.confirm("Delete this entry and its stored image? This cannot be undone.")) {
      return
    }

    setPendingAction("delete")
    try {
      const response = await fetch(`/api/entries/${entry.id}`, { method: "DELETE" })
      const payload = await readPayload(response)
      onDelete(entry.id)
      onNotice({ kind: "success", text: payload.message || "Entry deleted." })
      router.refresh()
    } catch (error) {
      onNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Unable to delete entry.",
      })
    } finally {
      setPendingAction(null)
    }
  }

  return (
    <article className={`${styles.card} ${styles.entry}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.thumbnail} src={entry.image_url} alt={entry.caption} />
      <form className={styles.form} onSubmit={save}>
        <div className={styles.field}>
          <label htmlFor={`caption-${entry.id}`}>Caption</label>
          <textarea
            className={styles.textarea}
            id={`caption-${entry.id}`}
            name="caption"
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            minLength={1}
            maxLength={280}
            required
          />
          <p className={styles.help}>{caption.length}/280 characters</p>
        </div>
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label htmlFor={`image-${entry.id}`}>Replace image</label>
            <input
              className={styles.input}
              id={`image-${entry.id}`}
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={`order-${entry.id}`}>Order</label>
            <input
              className={styles.input}
              id={`order-${entry.id}`}
              name="sort_order"
              type="number"
              step="1"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              required
            />
          </div>
        </div>
        <p className={styles.meta}>Last updated {entry.updated_at.slice(0, 10)}</p>
        <div className={styles.actions}>
          <button className={styles.button} disabled={pendingAction !== null} type="submit">
            {pendingAction === "save" ? "Saving…" : "Save changes"}
          </button>
          <button
            className={styles.dangerButton}
            disabled={pendingAction !== null}
            type="button"
            onClick={deleteEntry}
          >
            {pendingAction === "delete" ? "Deleting…" : "Delete"}
          </button>
        </div>
      </form>
    </article>
  )
}
