import { API_BASE_URL } from "./api-config"

import {
  ApiError,
  getApiErrorMessage,
} from "./api-error"


export interface ApiRequestOptions extends RequestInit {
  token?: string | null
  json?: unknown
}


export async function apiFetch(
  path: string,
  options: ApiRequestOptions = {}
): Promise<Response> {

  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("Invalid API path.")
  }

  const {
    token,
    json,
    headers: customHeaders,
    ...requestOptions
  } = options

  const headers = new Headers(customHeaders)

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json")
  }

  if (token) {
    headers.set(
      "Authorization",
      `Bearer ${token}`
    )
  }

  let body = requestOptions.body

  if (json !== undefined) {

    headers.set(
      "Content-Type",
      "application/json"
    )

    body = JSON.stringify(json)
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...requestOptions,
      headers,
      body,
    }
  )

  // Convert unsuccessful responses into ApiError
  if (!response.ok) {

    let errorBody: unknown = null

    try {
      errorBody = await response.json()
    } catch {
      // Not a JSON error response
    }

    throw new ApiError(
      response.status,
      getApiErrorMessage(
        errorBody,
        `Request failed (${response.status})`
      ),
      errorBody
    )
  }

  return response
}


// JSON responses
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {

  const response = await apiFetch(
    path,
    options
  )

  // DELETE endpoints returning HTTP 204
  if (response.status === 204) {
    return undefined as T
  }

  return await response.json() as T
}


// Binary responses, such as generated images
export async function apiBlob(
  path: string,
  options: ApiRequestOptions = {}
): Promise<Blob> {

  const response = await apiFetch(
    path,
    options
  )

  return response.blob()
}