import { ApiError } from "@/shared/api/api-error"

import { authApi } from "../api/auth-api"

import { useAuthStore } from "../store/auth-store"

import type {
  LoginRequest,
  UserResponse,
} from "../types/auth-types"


interface PendingRefresh {

  sessionVersion: number

  promise: Promise<string>
}


// Shared refresh request
let pendingRefresh: PendingRefresh | null = null

let pendingRestore: Promise<void> | null = null


// Authenticate and initialize user session
export async function loginSession(
  credentials: LoginRequest
): Promise<UserResponse> {

  const tokens = await authApi.login(
    credentials
  )

  const user = await authApi.getMe(
    tokens.access_token
  )

  useAuthStore.getState().startSession(
    tokens,
    user
  )

  return user
}


// Refresh an expired access token
export function refreshAccessToken(): Promise<string> {

  const state = useAuthStore.getState()

  const version = state.sessionVersion

  const refreshToken = state.refreshToken


  // Reuse an existing refresh request
  if (
    pendingRefresh
    && pendingRefresh.sessionVersion === version
  ) {

    return pendingRefresh.promise
  }


  if (!refreshToken) {

    return Promise.reject(
      new ApiError(
        401,
        "Your session has expired. Please sign in again."
      )
    )
  }


  const promise = authApi.refresh({
    refresh_token: refreshToken,
  })

    .then((tokens) => {

      const updated = useAuthStore
        .getState()
        .updateTokens(tokens, version)

      if (!updated) {

        throw new ApiError(
          401,
          "Authentication session has changed."
        )
      }

      return tokens.access_token
    })

    .catch((error: unknown) => {

      // Clear only the session that initiated this refresh
      if (
        useAuthStore.getState().sessionVersion === version
        && error instanceof ApiError
        && (error.status === 401 || error.status === 403)
      ) {

        useAuthStore.getState().clearSession()
      }

      throw error
    })

    .finally(() => {

      if (pendingRefresh?.promise === promise) {

        pendingRefresh = null
      }
    })


  pendingRefresh = {
    sessionVersion: version,
    promise,
  }

  return promise
}


// Restore authentication after refreshing the browser page
export function restoreSession(): Promise<void> {

  const state = useAuthStore.getState()

  if (state.initialized) {

    return Promise.resolve()
  }

  if (pendingRestore) {

    return pendingRestore
  }

  const version = state.sessionVersion

  pendingRestore = (async () => {

    try {

      if (!state.refreshToken) {

        return
      }

      const accessToken = await refreshAccessToken()

      const user = await authApi.getMe(
        accessToken
      )

      if (
        useAuthStore.getState().sessionVersion === version
      ) {

        useAuthStore.getState().setUser(user)
      }

    } catch (error) {

      if (
        useAuthStore.getState().sessionVersion === version
        && error instanceof ApiError
        && (error.status === 401 || error.status === 403)
      ) {

        useAuthStore.getState().clearSession()

      } else {

        console.error("Unable to restore authentication session.")
      }

    } finally {

      useAuthStore.getState().setInitialized(true)
    }

  })().finally(() => {

    pendingRestore = null
  })

  return pendingRestore
}


// Revoke refresh token and close the local session
export async function logoutSession(): Promise<void> {

  const version = useAuthStore.getState().sessionVersion

  // Wait for an ongoing refresh-token rotation
  if (
    pendingRefresh
    && pendingRefresh.sessionVersion === version
  ) {

    try {

      await pendingRefresh.promise

    } catch {

      // Continue logging out.
    }
  }

  const state = useAuthStore.getState()

  // Do not log out a newly created session
  if (state.sessionVersion !== version) {

    return
  }

  const accessToken = state.accessToken
  const refreshToken = state.refreshToken

  state.clearSession()

  if (refreshToken) {

    await authApi.logout(
      refreshToken,
      accessToken
    )
  }
}