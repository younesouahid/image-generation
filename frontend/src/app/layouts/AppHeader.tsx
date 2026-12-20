import { useLocation } from "react-router-dom"

import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import { useUIStore } from "@/shared/stores/ui-store"

import { toast } from "sonner"

import {
  useSettings,
  useUpdateSettings,
  useSettingsSaving,
} from "@/features/settings/hooks/use-settings"

import { getErrorMessage } from
  "@/shared/api/api-error"

import type { Theme } from
  "@/shared/api/api-types"


interface AppHeaderProps {
  onOpenMobile: () => void
}


export function AppHeader({
  onOpenMobile,
}: AppHeaderProps) {
  const location = useLocation()

  const settings = useSettings()
const updateSettings = useUpdateSettings()
const isSaving = useSettingsSaving()

  const theme = useUIStore(
    (state) => state.theme
  )

  const collapsed = useUIStore(
    (state) => state.sidebarCollapsed
  )

  const toggleSidebar = useUIStore(
    (state) => state.toggleSidebar
  )



  let pageTitle = "Workspace"

  if (location.pathname.startsWith("/app/chat/")) {
    pageTitle = "Conversation"
  } else if (
    location.pathname.startsWith("/app/gallery")
  ) {
    pageTitle = "Image gallery"
  } else if (
    location.pathname.startsWith("/app/settings")
  ) {
    pageTitle = "Settings"
  }

  async function handleToggleTheme() {
  if (!settings.data || isSaving) {
    return
  }

  const nextTheme: Theme =
    theme === "dark" ? "LIGHT" : "DARK"

  try {
    await updateSettings.mutateAsync({
      theme: nextTheme,
    })
  } catch (error) {
    toast.error(getErrorMessage(error))
  }
}


  return (
    <header
      className="flex h-16 shrink-0 items-center
                 justify-between gap-3
                 border-b border-border
                 bg-background px-4 sm:px-6"
    >
      <div className="flex items-center gap-3">

        {/* Mobile navigation */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenMobile}
          aria-label="Open navigation"
          className="rounded-lg lg:hidden"
        >
          <Menu className="size-5" />
        </Button>


        {/* Desktop sidebar toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          aria-label={
            collapsed
              ? "Expand sidebar"
              : "Collapse sidebar"
          }
          title={
            collapsed
              ? "Expand sidebar"
              : "Collapse sidebar"
          }
          className="hidden rounded-lg lg:inline-flex"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-5" />
          ) : (
            <PanelLeftClose className="size-5" />
          )}
        </Button>

        <span className="text-sm font-medium">
          {pageTitle}
        </span>
      </div>


      {/* Theme button */}
      <Button
        variant="ghost"
        size="icon"
onClick={handleToggleTheme}
disabled={!settings.data || isSaving}        
aria-label={
          theme === "dark"
            ? "Switch to light mode"
            : "Switch to dark mode"
        }
        title={
          theme === "dark"
            ? "Switch to light mode"
            : "Switch to dark mode"
        }
        className="rounded-lg"
      >
        {theme === "dark" ? (
          <Sun className="size-5" />
        ) : (
          <Moon className="size-5" />
        )}
      </Button>
    </header>
  )
}