import { create } from "zustand"

type UITheme = "light" | "dark"

interface UIState {
  theme: UITheme
  sidebarCollapsed: boolean

  setTheme: (theme: UITheme) => void
  toggleTheme: () => void
  toggleSidebar: () => void
}

function getInitialTheme(): UITheme {
  try {
    return localStorage.getItem("theme") === "light"
      ? "light"
      : "dark"
  } catch {
    return "dark"
  }
}

export const useUIStore = create<UIState>((set, get) => ({
  theme: getInitialTheme(),

  sidebarCollapsed: false,

  setTheme: (theme) => {
    document.documentElement.classList.toggle(
      "dark",
      theme === "dark"
    )

    try {
      localStorage.setItem("theme", theme)
    } catch {
      // Keep the theme for the current session.
    }

    set({ theme })
  },

  toggleTheme: () => {
    const nextTheme =
      get().theme === "dark" ? "light" : "dark"

    get().setTheme(nextTheme)
  },

  toggleSidebar: () => {
    set((state) => ({
      sidebarCollapsed: !state.sidebarCollapsed,
    }))
  },
}))