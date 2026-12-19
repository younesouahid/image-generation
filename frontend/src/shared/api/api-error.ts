export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(
    status: number,
    message: string,
    body: unknown = null
  ) {
    super(message)

    this.name = "ApiError"
    this.status = status
    this.body = body
  }
}

export function getApiErrorMessage(
  body: unknown,
  fallback: string
): string {
  if (
    typeof body !== "object"
    || body === null
    || !("detail" in body)
  ) {
    return fallback
  }

  const detail = body.detail

  // Standard FastAPI HTTPException
  if (typeof detail === "string") {
    return detail
  }

  // Pydantic validation errors
  if (Array.isArray(detail)) {
    const messages = detail
      .map((error: unknown) => {
        if (
          typeof error === "object"
          && error !== null
          && "msg" in error
          && typeof error.msg === "string"
        ) {
          return error.msg
        }

        return ""
      })
      .filter(Boolean)

    if (messages.length > 0) {
      return messages.join(". ")
    }
  }

  return fallback
}

export function getErrorMessage(
  error: unknown
): string {
  if (error instanceof ApiError) {
    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return "An unexpected error occurred."
}