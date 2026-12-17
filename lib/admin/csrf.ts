import { HttpError } from "@/lib/admin/http"

function forwardedOrigin(request: Request): string | null {
  const host = request.headers.get("x-forwarded-host")
  if (!host) return null

  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim()
  return `${proto === "http" ? "http" : "https"}://${host.split(",")[0].trim()}`
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin")
  if (!origin) {
    throw new HttpError(403, "Request origin could not be verified.")
  }

  let normalizedOrigin: string
  try {
    normalizedOrigin = new URL(origin).origin
  } catch {
    throw new HttpError(403, "Request origin is invalid.")
  }

  const requestOrigin = new URL(request.url).origin
  const allowedOrigins = new Set([requestOrigin])
  const proxyOrigin = forwardedOrigin(request)
  if (proxyOrigin) allowedOrigins.add(proxyOrigin)

  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL
  if (configuredOrigin) {
    try {
      allowedOrigins.add(new URL(configuredOrigin).origin)
    } catch {
      console.error("NEXT_PUBLIC_SITE_URL is not a valid URL")
    }
  }

  if (!allowedOrigins.has(normalizedOrigin)) {
    throw new HttpError(403, "Cross-origin request blocked.")
  }
}
