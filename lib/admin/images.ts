import "server-only"

import sharp from "sharp"

import { HttpError } from "@/lib/admin/http"
import type { EntrySection } from "@/lib/admin/types"
import { MAX_IMAGE_BYTES } from "@/lib/admin/validation"
import { createClient } from "@/lib/supabase/server"

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

const IMAGE_BUCKET = "entry-images"
const STAGING_BUCKET = "uploads-staging"
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"])

function assertOwnedStagedPath(
  path: string,
  section: EntrySection,
  userId: string,
) {
  const expectedPrefix = `${section}/${userId}/`
  const safePath = /^[a-z]+\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:jpe?g|png|webp)$/i

  if (!path.startsWith(expectedPrefix) || !safePath.test(path)) {
    throw new HttpError(400, "The staged image path is invalid.")
  }
}

async function optimizeImage(input: Buffer): Promise<Buffer> {
  if (input.byteLength === 0 || input.byteLength > MAX_IMAGE_BYTES) {
    throw new HttpError(400, "Image must be 5 MB or smaller.")
  }

  try {
    const metadata = await sharp(input, { failOn: "error" }).metadata()
    if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
      throw new HttpError(400, "Image contents must be JPG, PNG, or WebP.")
    }

    return await sharp(input, { failOn: "error" })
      .rotate()
      .resize({
        width: 1600,
        height: 1600,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82, effort: 4 })
      .toBuffer()
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, "The uploaded image could not be processed.")
  }
}

export async function promoteStagedEntryImage(
  supabase: SupabaseClient,
  stagedPath: string,
  section: EntrySection,
  userId: string,
) {
  assertOwnedStagedPath(stagedPath, section, userId)

  const { data: stagedImage, error: downloadError } = await supabase.storage
    .from(STAGING_BUCKET)
    .download(stagedPath)

  if (downloadError || !stagedImage) {
    throw new HttpError(400, "The staged image could not be read.")
  }

  let body: Buffer
  try {
    body = await optimizeImage(Buffer.from(await stagedImage.arrayBuffer()))
  } finally {
    const { error: cleanupError } = await supabase.storage
      .from(STAGING_BUCKET)
      .remove([stagedPath])
    if (cleanupError) {
      console.error("Failed to remove staged image", { stagedPath, cleanupError })
    }
  }

  const imagePath = `${section}/${userId}/${crypto.randomUUID()}.webp`
  const { error: uploadError } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(imagePath, body, {
      cacheControl: "31536000",
      contentType: "image/webp",
      upsert: false,
    })

  if (uploadError) {
    throw new Error("Unable to store the optimized image.", {
      cause: uploadError,
    })
  }

  const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(imagePath)
  return { imagePath, imageUrl: data.publicUrl }
}

export async function removeEntryImage(
  supabase: SupabaseClient,
  imagePath: string,
): Promise<string | null> {
  const { error } = await supabase.storage.from(IMAGE_BUCKET).remove([imagePath])
  if (error) {
    console.error("Failed to remove entry image", { imagePath, error })
    return "The content was saved, but an old image could not be removed."
  }
  return null
}
