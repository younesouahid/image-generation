import { useState } from "react"

import { Outlet } from "react-router-dom"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"

import { cn } from "@/lib/utils"

import { useUIStore } from "@/shared/stores/ui-store"

import { AppSidebar } from "./AppSidebar"
import { AppHeader } from "./AppHeader"

import { ThemeSynchronizer } from
  "@/features/settings/components/ThemeSynchronizer"


export function AppLayout() {
  const collapsed = useUIStore(
    (state) => state.sidebarCollapsed
  )

  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div
      className="flex h-dvh overflow-hidden
                 bg-background text-foreground"
    >

      <ThemeSynchronizer />

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 overflow-hidden",
          "border-r border-border lg:flex",
          "transition-[width] duration-300",
          collapsed ? "w-[72px]" : "w-[280px]"
        )}
      >
        <div className="w-full">
          <AppSidebar collapsed={collapsed} />
        </div>
      </aside>


      {/* Mobile navigation drawer */}
      <Sheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
      >
        <SheetContent
          side="left"
          className="w-[min(90vw,320px)]
                     sm:max-w-[320px] p-0"
        >
          <SheetTitle className="sr-only">
            Navigation
          </SheetTitle>

          <SheetDescription className="sr-only">
            Workspace and conversation navigation
          </SheetDescription>

          <AppSidebar
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>


      {/* Main application area */}
      <div
        className="flex min-w-0 flex-1 flex-col"
      >
        <AppHeader
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <Outlet />
        </main>
      </div>

    </div>
  )
}