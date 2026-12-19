import { useEffect, type PropsWithChildren } from "react"

import { LoaderCircle, Sparkles } from "lucide-react"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { restoreSession } from "@/features/auth/services/auth-session"

export function SessionProvider({
  children,
}: PropsWithChildren) {
  const initialized = useAuthStore(
    (state) => state.initialized
  )

  useEffect(() => {
    if (!initialized) {
      void restoreSession().catch((error) => {
        console.error("Session restoration failed.", error)

        useAuthStore
          .getState()
          .setInitialized(true)
      })
    }
  }, [initialized])

  if (!initialized) {
    return (
      <div
        className="flex min-h-screen items-center
                   justify-center bg-background"
      >
        <div
          className="flex flex-col items-center gap-5"
          role="status"
        >
          <div
            className="flex size-16 items-center
                       justify-center rounded-2xl
                       bg-primary/10"
          >
            <Sparkles className="size-8 text-primary" />
          </div>

          <h1 className="text-xl font-semibold">
            Qwen Creative Studio
          </h1>

          <div
            className="flex items-center gap-2
                       text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" />

            Initializing your workspace...
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}