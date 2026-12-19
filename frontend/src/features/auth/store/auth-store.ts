import { create } from "zustand"

import type {
  TokenResponse,
  UserResponse,
} from "../types/auth-types"


const REFRESH_TOKEN_KEY = "qwen-refresh-token"


function readRefreshToken(): string | null {

  try {

    return sessionStorage.getItem(
      REFRESH_TOKEN_KEY
    )

  } catch {

    return null
  }
}


function persistRefreshToken(
  token: string | null
): void {

  try {

    if (token) {

      sessionStorage.setItem(
        REFRESH_TOKEN_KEY,
        token
      )

    } else {

      sessionStorage.removeItem(
        REFRESH_TOKEN_KEY
      )
    }

  } catch {

    // Authentication can still work in memory.
  }
}


interface AuthState {

  accessToken: string | null

  refreshToken: string | null

  user: UserResponse | null

  initialized: boolean

  // Prevent old requests from modifying a new session
  sessionVersion: number

  startSession: (
    tokens: TokenResponse,
    user: UserResponse
  ) => void

  updateTokens: (
    tokens: TokenResponse,
    expectedVersion: number
  ) => boolean

  setUser: (user: UserResponse | null) => void

  setInitialized: (initialized: boolean) => void

  clearSession: () => void
}


export const useAuthStore = create<AuthState>(
  (set, get) => ({

    accessToken: null,

    refreshToken: readRefreshToken(),

    user: null,

    initialized: false,

    sessionVersion: 0,


    startSession: (tokens, user) => {

      persistRefreshToken(
        tokens.refresh_token
      )

      set((state) => ({

        accessToken: tokens.access_token,

        refreshToken: tokens.refresh_token,

        user,

        initialized: true,

        sessionVersion: state.sessionVersion + 1,

      }))
    },


    updateTokens: (tokens, expectedVersion) => {

      if (
        get().sessionVersion !== expectedVersion
      ) {
        return false
      }

      persistRefreshToken(
        tokens.refresh_token
      )

      set({

        accessToken: tokens.access_token,

        refreshToken: tokens.refresh_token,

      })

      return true
    },


    setUser: (user) => {

      set({ user })
    },


    setInitialized: (initialized) => {

      set({ initialized })
    },


    clearSession: () => {

      persistRefreshToken(null)

      set((state) => ({

        accessToken: null,

        refreshToken: null,

        user: null,

        initialized: true,

        sessionVersion: state.sessionVersion + 1,

      }))
    },

  })
)