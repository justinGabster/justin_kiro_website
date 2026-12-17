import { HttpError } from "@/lib/admin/http"
import { isEntrySection, type EntrySection } from "@/lib/admin/types"

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const

export function parseSection(value: unknown): EntrySection {
  if (!isEntrySection(value)) {
    throw new HttpError(400, "Section must be project, event, or certification.")
  }
  return value
}

export function parseCaption(value: unknown): string {
  if (typeof value !== "string") {
    throw new HttpError(400, "Caption is required.")
  }

  const caption = value.trim()
  if (caption.length < 1 || caption.length > 280) {
    throw new HttpError(400, "Caption must be between 1 and 280 characters.")
  }
  return caption
}

export function parseDescription(value: unknown): string {
  if (typeof value !== "string") {
    throw new HttpError(400, "Short description is required.")
  }

  const description = value.trim()
  if (description.length < 1 || description.length > 280) {
    throw new HttpError(
      400,
      "Short description must be between 1 and 280 characters.",
    )
  }
  return description
}

export function parseSortOrder(value: unknown, fallback = 0): number {
  if (value === undefined || value === null || value === "") return fallback

  const parsed = typeof value === "number" ? value : Number(value)
  if (!Number.isSafeInteger(parsed)) {
    throw new HttpError(400, "Order must be a whole number.")
  }
  return parsed
}

export function parseStagedPath(value: unknown, required = true): string | null {
  if ((value === undefined || value === null || value === "") && !required) {
    return null
  }
  if (typeof value !== "string" || value.length > 300) {
    throw new HttpError(400, required ? "An image is required." : "The staged image path is invalid.")
  }
  return value
}

export function parseRequiredImage(value: FormDataEntryValue | null): File {
  if (!(value instanceof File) || value.size === 0) {
    throw new HttpError(400, "An image is required.")
  }
  validateImageFile(value)
  return value
}

export function parseOptionalImage(
  value: FormDataEntryValue | null,
): File | null {
  if (value === null || (value instanceof File && value.size === 0)) return null
  if (!(value instanceof File)) {
    throw new HttpError(400, "The image upload is invalid.")
  }
  validateImageFile(value)
  return value
}

function validateImageFile(file: File) {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new HttpError(400, "Image must be 5 MB or smaller.")
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    throw new HttpError(400, "Image must be a JPG, PNG, or WebP file.")
  }
}

export function parseUuid(value: string): string {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  if (!uuid.test(value)) throw new HttpError(400, "Entry ID is invalid.")
  return value
}
