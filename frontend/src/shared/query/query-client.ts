import { QueryClient } from "@tanstack/react-query"

import { ApiError } from "@/shared/api/api-error"
import { useAuthStore } from "@/features/auth/store/auth-store"

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,

      gcTime: 5 * 60 * 1000,

      refetchOnWindowFocus: false,

      refetchOnReconnect: true,

      networkMode: "always",

      retry: (failureCount, error) => {
        if (
          error instanceof ApiError &&
          error.status >= 400 &&
          error.status < 500
        ) {
          return false
        }

        return failureCount < 2
      },
    },

    mutations: {
      retry: false,

      networkMode: "always",
    },
  },
})

// Clear private cached data when the session changes.
const unsubscribe = useAuthStore.subscribe(
  (state, previousState) => {
    if (
      state.sessionVersion !== previousState.sessionVersion
    ) {
      queryClient.clear()
    }
  }
)

if (import.meta.hot) {
  import.meta.hot.dispose(unsubscribe)
}