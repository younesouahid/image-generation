import { useEffect } from "react"

import { useSettings } from "../hooks/use-settings"
import { useUIStore } from "@/shared/stores/ui-store"

export function ThemeSynchronizer() {
  const settings = useSettings()

  const setTheme = useUIStore(
    (state) => state.setTheme
  )

  const preference = settings.data?.theme

  useEffect(() => {
    if (!preference) {
      return
    }

    if (preference === "LIGHT") {
      setTheme("light")
      return
    }

    if (preference === "DARK") {
      setTheme("dark")
      return
    }

    const mediaQuery = window.matchMedia(
      "(prefers-color-scheme: dark)"
    )

    function applySystemTheme() {
      setTheme(
        mediaQuery.matches ? "dark" : "light"
      )
    }

    applySystemTheme()

    mediaQuery.addEventListener(
      "change",
      applySystemTheme
    )

    return () => {
      mediaQuery.removeEventListener(
        "change",
        applySystemTheme
      )
    }
  }, [preference, setTheme])

  return null
}