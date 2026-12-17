export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = "HttpError"
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof HttpError) {
    return Response.json({ error: error.message }, { status: error.status })
  }

  console.error("Admin API request failed", error)
  return Response.json(
    { error: "The request could not be completed. Please try again." },
    { status: 500 },
  )
}
