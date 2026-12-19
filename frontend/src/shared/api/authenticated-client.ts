import {
  apiFetch,
  apiRequest,
  apiBlob,
  type ApiRequestOptions,
} from "./http-client"

import { ApiError } from "./api-error"

import {
  useAuthStore,
} from "@/features/auth/store/auth-store"

import {
  refreshAccessToken,
} from "@/features/auth/services/auth-session"


type AuthenticatedOptions = Omit<
  ApiRequestOptions,
  "token"
>


async function withAuthentication<T>(
  request: (token: string) => Promise<T>
): Promise<T> {

  const initialState = useAuthStore.getState()

  const version = initialState.sessionVersion

  // Restore access token if necessary
  const accessToken =
    initialState.accessToken
    ?? await refreshAccessToken()


  if (
    useAuthStore.getState().sessionVersion !== version
  ) {

    throw new ApiError(
      401,
      "Authentication session has changed."
    )
  }


  try {

    return await request(accessToken)

  } catch (error) {

    // Refresh only after authentication failure
    if (
      !(error instanceof ApiError)
      || error.status !== 401
    ) {

      throw error
    }

    const currentState = useAuthStore.getState()

    // Prevent retrying a request using another user's session
    if (currentState.sessionVersion !== version) {

      throw error
    }

    // Another request may have already refreshed the token
    const renewedToken =
      currentState.accessToken
      && currentState.accessToken !== accessToken

        ? currentState.accessToken

        : await refreshAccessToken()


    if (
      useAuthStore.getState().sessionVersion !== version
    ) {

      throw new ApiError(
        401,
        "Authentication session has changed."
      )
    }

    // Retry once with the renewed token
    return request(renewedToken)
  }
}


// Authenticated JSON requests
export function authenticatedRequest<T>(
  path: string,
  options: AuthenticatedOptions = {}
): Promise<T> {

  return withAuthentication((token) =>

    apiRequest<T>(
      path,
      {
        ...options,
        token,
      }
    )
  )
}


// Authenticated raw responses, including SSE
export function authenticatedFetch(
  path: string,
  options: AuthenticatedOptions = {}
): Promise<Response> {

  return withAuthentication((token) =>

    apiFetch(
      path,
      {
        ...options,
        token,
      }
    )
  )
}


// Authenticated binary downloads
export function authenticatedBlob(
  path: string,
  options: AuthenticatedOptions = {}
): Promise<Blob> {

  return withAuthentication((token) =>

    apiBlob(
      path,
      {
        ...options,
        token,
      }
    )
  )
}