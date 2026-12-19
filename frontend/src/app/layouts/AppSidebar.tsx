import { NavLink, useNavigate } from "react-router-dom"

import {
  Sparkles,
  Plus,
  LayoutGrid,
  Images,
  Settings,
  ChevronsUpDown,
  LogOut,
  UserRound,
  LoaderCircle,
} from "lucide-react"

import { toast } from "sonner"

import { Button } from "@/components/ui/button"

import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar"

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu"

import { cn } from "@/lib/utils"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { logoutSession } from "@/features/auth/services/auth-session"

import { useCreateChat } from "@/features/chats/hooks/use-chats"

import { ChatHistory } from "@/features/chats/components/ChatHistory"

import { getErrorMessage } from "@/shared/api/api-error"


interface AppSidebarProps {
  collapsed?: boolean
  onNavigate?: () => void
}


const navigation = [
  {
    label: "Workspace",
    path: "/app",
    icon: LayoutGrid,
  },
  {
    label: "Gallery",
    path: "/app/gallery",
    icon: Images,
  },
]


export function AppSidebar({
  collapsed = false,
  onNavigate,
}: AppSidebarProps) {
  const navigate = useNavigate()

  const user = useAuthStore(
    (state) => state.user
  )

  const createChat = useCreateChat()


  // Create a new conversation.
  async function handleNewChat() {
    try {
      const chat = await createChat.mutateAsync({
        title: "New conversation",
        mode: "AUTO",
      })

      navigate(`/app/chat/${chat.id}`)

      onNavigate?.()

    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }


  // Sign out the current user.
  async function handleLogout() {
    try {
      await logoutSession()

    } catch {
      toast.warning("Signed out locally", {
        description:
          "Server logout could not be confirmed.",
      })
    }
  }


  const initials =
    user?.username?.slice(0, 2).toUpperCase() ?? "U"


  return (
    <div
      className="flex h-full min-h-0 flex-col
                 bg-card text-foreground"
    >

      {/* ============================= */}
      {/* Logo */}
      {/* ============================= */}

      <div
        className={cn(
          "flex h-20 shrink-0 items-center gap-3 px-5",
          collapsed && "justify-center px-2"
        )}
      >
        <div
          className="flex size-10 shrink-0
                     items-center justify-center
                     rounded-xl bg-primary
                     text-primary-foreground"
        >
          <Sparkles className="size-5" />
        </div>

        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate font-semibold">
              Qwen Studio
            </p>

            <p className="truncate text-xs text-muted-foreground">
              Creative workspace
            </p>
          </div>
        )}
      </div>


      {/* ============================= */}
      {/* New conversation */}
      {/* ============================= */}

      <div
        className={cn(
          "px-4 pb-5",
          collapsed && "px-3"
        )}
      >
        <Button
          onClick={handleNewChat}
          disabled={createChat.isPending}
          title="New conversation"
          aria-label="New conversation"
          className={cn(
            "h-11 w-full rounded-xl gap-2",
            "transition-all active:scale-[0.98]",
            collapsed && "px-0"
          )}
        >
          {createChat.isPending ? (
            <LoaderCircle
              className="size-4 animate-spin"
            />
          ) : (
            <Plus className="size-5" />
          )}

          {!collapsed && (
            createChat.isPending
              ? "Creating..."
              : "New conversation"
          )}
        </Button>
      </div>


      {/* ============================= */}
      {/* Main navigation */}
      {/* ============================= */}

      <nav
        aria-label="Main navigation"
        className="space-y-1 px-3"
      >
        {navigation.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end
              onClick={onNavigate}
              title={item.label}
              aria-label={item.label}
              className={({ isActive }) =>
                cn(
                  "flex h-10 items-center gap-3",
                  "rounded-lg px-3 text-sm",
                  "transition-colors",

                  isActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",

                  collapsed && "justify-center px-0"
                )
              }
            >
              <Icon className="size-4 shrink-0" />

              {!collapsed && item.label}
            </NavLink>
          )
        })}
      </nav>


      {/* ============================= */}
      {/* Conversation history */}
      {/* ============================= */}

      <ChatHistory
        collapsed={collapsed}
        onNavigate={onNavigate}
      />


      {/* ============================= */}
      {/* Sidebar footer */}
      {/* ============================= */}

      <div
        className="shrink-0 space-y-2
                   border-t border-border p-3"
      >

        {/* Settings navigation */}

        <NavLink
          to="/app/settings"
          onClick={onNavigate}
          title="Settings"
          aria-label="Settings"
          className={({ isActive }) =>
            cn(
              "flex h-10 items-center gap-3",
              "rounded-lg px-3 text-sm",
              "transition-colors",

              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",

              collapsed && "justify-center px-0"
            )
          }
        >
          <Settings className="size-4 shrink-0" />

          {!collapsed && "Settings"}
        </NavLink>


        {/* ============================= */}
        {/* User account dropdown */}
        {/* ============================= */}

        <DropdownMenu>

          <DropdownMenuTrigger asChild>
            <button
              type="button"
              title="Account menu"
              aria-label="Account menu"
              className={cn(
                "flex w-full items-center gap-3",
                "rounded-xl p-2 text-left",
                "transition-colors hover:bg-muted",
                "focus-visible:outline-2",

                collapsed && "justify-center"
              )}
            >
              {/* User avatar */}

              <Avatar className="size-9 shrink-0">
                <AvatarFallback
                  className="bg-primary/15
                             font-medium text-primary"
                >
                  {initials}
                </AvatarFallback>
              </Avatar>


              {/* User information */}

              {!collapsed && (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {user?.username ?? "User"}
                    </p>

                    <p className="truncate text-xs text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>

                  <ChevronsUpDown
                    className="size-4 shrink-0
                               text-muted-foreground"
                  />
                </>
              )}

            </button>
          </DropdownMenuTrigger>


          {/* Dropdown content */}

          <DropdownMenuContent
            side={collapsed ? "right" : "top"}
            align="start"
            sideOffset={8}
            className="w-60 rounded-xl"
          >

            <DropdownMenuLabel>
              <div className="space-y-1">
                <p className="font-medium">
                  {user?.username ?? "My account"}
                </p>

                <p
                  className="truncate text-xs
                             font-normal
                             text-muted-foreground"
                >
                  {user?.email}
                </p>
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />


            {/* Profile settings */}

            <DropdownMenuItem
              onSelect={() => {
                navigate("/app/settings")
                onNavigate?.()
              }}
              className="cursor-pointer"
            >
              <UserRound className="size-4" />

              Profile settings
            </DropdownMenuItem>

            <DropdownMenuSeparator />


            {/* Logout */}

            <DropdownMenuItem
              onSelect={() => void handleLogout()}
              className="cursor-pointer text-destructive"
            >
              <LogOut className="size-4" />

              Sign out
            </DropdownMenuItem>

          </DropdownMenuContent>

        </DropdownMenu>

      </div>
    </div>
  )
}