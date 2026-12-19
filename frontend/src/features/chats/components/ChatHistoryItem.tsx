import { NavLink } from "react-router-dom"

import {
  MessageSquare,
  Image as ImageIcon,
  MoreHorizontal,
  Pencil,
  Trash2,
  Pin,
  PinOff,
  Archive,
  ArchiveRestore,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"

import { cn } from "@/lib/utils"

import type {
  ChatResponse,
} from "@/shared/api/api-types"


interface ChatHistoryItemProps {
  chat: ChatResponse

  collapsed?: boolean

  busy?: boolean

  onNavigate?: () => void

  onRename: (chat: ChatResponse) => void

  onDelete: (chat: ChatResponse) => void

  onTogglePin: (chat: ChatResponse) => void

  onToggleArchive: (chat: ChatResponse) => void
}


export function ChatHistoryItem({
  chat,
  collapsed = false,
  busy = false,
  onNavigate,
  onRename,
  onDelete,
  onTogglePin,
  onToggleArchive,
}: ChatHistoryItemProps) {

  const Icon =
    chat.is_pinned && !chat.is_archived
      ? Pin
      : chat.mode === "IMAGE"
        ? ImageIcon
        : MessageSquare


  return (
    <div
      className="group flex min-w-0
                 items-center gap-1 rounded-lg"
    >

      {/* Conversation link */}

      <NavLink
        to={`/app/chat/${chat.id}`}
        onClick={onNavigate}
        title={chat.title}
        aria-label={chat.title}
        className={({ isActive }) =>
          cn(
            "flex h-10 min-w-0 flex-1",
            "items-center gap-3 rounded-lg px-3",
            "text-sm transition-colors",

            isActive
              ? "bg-primary/10 font-medium text-primary"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",

            collapsed &&
              "justify-center px-0"
          )
        }
      >
        <Icon
          className={cn(
            "size-4 shrink-0",

            chat.is_pinned &&
              !chat.is_archived &&
              "text-primary"
          )}
        />

        {!collapsed && (
          <span className="truncate">
            {chat.title || "Untitled conversation"}
          </span>
        )}
      </NavLink>


      {/* Action menu */}

      {!collapsed && (
        <DropdownMenu>

          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              disabled={busy}
              title="Conversation actions"
              aria-label={`Actions for ${chat.title}`}
              className="size-8 shrink-0
                         rounded-lg
                         text-muted-foreground
                         lg:opacity-60
                         lg:group-hover:opacity-100
                         focus-visible:opacity-100"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>


          <DropdownMenuContent
            side="right"
            align="start"
            sideOffset={6}
            className="w-52 rounded-xl"
          >

            {/* Rename */}

            <DropdownMenuItem
              onSelect={() => onRename(chat)}
              disabled={busy}
              className="cursor-pointer"
            >
              <Pencil className="size-4" />

              Rename
            </DropdownMenuItem>


            {/* Pin / unpin */}

            {!chat.is_archived && (
              <DropdownMenuItem
                onSelect={() => onTogglePin(chat)}
                disabled={busy}
                className="cursor-pointer"
              >
                {chat.is_pinned ? (
                  <>
                    <PinOff className="size-4" />

                    Unpin conversation
                  </>
                ) : (
                  <>
                    <Pin className="size-4" />

                    Pin conversation
                  </>
                )}
              </DropdownMenuItem>
            )}


            {/* Archive / restore */}

            <DropdownMenuItem
              onSelect={() => onToggleArchive(chat)}
              disabled={busy}
              className="cursor-pointer"
            >
              {chat.is_archived ? (
                <>
                  <ArchiveRestore className="size-4" />

                  Restore conversation
                </>
              ) : (
                <>
                  <Archive className="size-4" />

                  Archive conversation
                </>
              )}
            </DropdownMenuItem>


            <DropdownMenuSeparator />


            {/* Delete */}

            <DropdownMenuItem
              onSelect={() => onDelete(chat)}
              disabled={busy}
              className="cursor-pointer text-destructive"
            >
              <Trash2 className="size-4" />

              Delete conversation
            </DropdownMenuItem>

          </DropdownMenuContent>

        </DropdownMenu>
      )}

    </div>
  )
}