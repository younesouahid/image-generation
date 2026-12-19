import { SessionProvider } from "@/app/providers/SessionProvider"

import { AppRouter } from "@/app/router/AppRouter"

import { Toaster } from "@/components/ui/sonner"

import { useUIStore } from "@/shared/stores/ui-store"


function App() {
  const theme = useUIStore(
    (state) => state.theme
  )

  return (
    <SessionProvider>
      <AppRouter />

      <Toaster
        theme={theme}
        position="top-right"
        richColors
        closeButton
      />
    </SessionProvider>
  )
}

export default App