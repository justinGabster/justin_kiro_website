import { NextResponse } from "next/server";

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

export async function readAuthBody(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      const body: unknown = await request.json();
      return body && typeof body === "object"
        ? (body as Record<string, unknown>)
        : null;
    }

    const formData = await request.formData();
    return Object.fromEntries(formData.entries());
  } catch {
    return null;
  }
}

export function json(
  body: Record<string, unknown>,
  init?: ResponseInit,
) {
  const response = NextResponse.json(body, init);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
