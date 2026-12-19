import { useState } from "react"

import { useNavigate } from "react-router-dom"

import {
  Search,
  RefreshCw,
  LoaderCircle,
  Archive,
  MessageSquare,
  Pin,
  ChevronDown,
} from "lucide-react"

import { toast } from "sonner"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import { cn } from "@/lib/utils"

import { getErrorMessage } from "@/shared/api/api-error"

import type {
  ChatResponse,
  ChatUpdate,
} from "@/shared/api/api-types"

import { useUpdateChat } from "../hooks/use-chats"

import { useInfiniteChats } from "../hooks/use-infinite-chats"

import { groupChats } from "../utils/group-chats"

import { ChatHistoryItem } from "./ChatHistoryItem"

import {
  ChatActionDialog,
  type ChatAction,
} from "./ChatActionDialog"


interface ChatHistoryProps {
  collapsed?: boolean
  onNavigate?: () => void
}


export function ChatHistory({
  collapsed = false,
  onNavigate,
}: ChatHistoryProps) {

  const navigate = useNavigate()


  // Local interface state.
  const [search, setSearch] = useState("")

  const [showArchived, setShowArchived] =
    useState(false)

  const [action, setAction] =
    useState<ChatAction | null>(null)


  // Collapsed sidebar only shows active chats.
  const archived = collapsed
    ? false
    : showArchived


  // Server state.
  const chats = useInfiniteChats(archived)

  const updateChat = useUpdateChat()


  // Merge loaded pages and remove duplicate IDs.
  const loadedChats = [
    ...new Map(
      (chats.data?.pages.flat() ?? []).map(
        (chat) => [chat.id, chat] as const
      )
    ).values(),
  ]


  // Conversation search.
  const normalizedSearch = collapsed
    ? ""
    : search.trim().toLowerCase()

  const filteredChats = loadedChats.filter(
    (chat) =>
      chat.title
        .toLowerCase()
        .includes(normalizedSearch)
  )


  // Organize conversations into sections.
  const groups = groupChats(
    filteredChats,
    archived
  )


  // Redirect if the active conversation was removed.
  function leaveConversation(chatId: string) {
    if (
      window.location.pathname ===
      `/app/chat/${chatId}`
    ) {
      navigate("/app", {
        replace: true,
      })

      onNavigate?.()
    }
  }


  // Update conversation properties.
  async function updateConversation(
    chat: ChatResponse,
    data: ChatUpdate,
    successMessage: string
  ) {
    try {
      await updateChat.mutateAsync({
        chatId: chat.id,
        data,
      })

      toast.success(successMessage)

      if (data.is_archived === true) {
        leaveConversation(chat.id)
      }

    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }


  // Pin or unpin.
  async function handleTogglePin(
    chat: ChatResponse
  ) {
    await updateConversation(
      chat,
      {
        is_pinned: !chat.is_pinned,
      },
      chat.is_pinned
        ? "Conversation unpinned."
        : "Conversation pinned."
    )
  }


  // Archive or restore.
  async function handleToggleArchive(
    chat: ChatResponse
  ) {
    await updateConversation(
      chat,
      {
        is_archived: !chat.is_archived,
      },
      chat.is_archived
        ? "Conversation restored."
        : "Conversation archived."
    )
  }


  // Change the history view.
  function handleChangeView(
    showArchived: boolean
  ) {
    setShowArchived(showArchived)

    setSearch("")
  }


  return (
    <div
      className="mt-5 flex min-h-0 flex-1
                 flex-col border-t border-border
                 px-3 pt-4"
    >

      {!collapsed && (
        <>

          {/* Search */}

          <div className="relative mb-3">
            <Search
              className="pointer-events-none
                         absolute left-3 top-1/2
                         size-4 -translate-y-1/2
                         text-muted-foreground"
            />

            <Input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search conversations..."
              aria-label="Search loaded conversations"
              className="h-9 rounded-lg
                         bg-background pl-9 text-xs"
            />
          </div>


          {/* Active / archived switch */}

          <div
            className="mb-4 grid grid-cols-2
                       gap-1 rounded-lg
                       bg-muted p-1"
          >
            <button
              type="button"
              aria-pressed={!archived}
              onClick={() =>
                handleChangeView(false)
              }
              className={cn(
                "flex items-center justify-center",
                "gap-1.5 rounded-md px-2 py-2",
                "text-xs font-medium",
                "transition-colors",

                !archived
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <MessageSquare className="size-3.5" />

              Active
            </button>


            <button
              type="button"
              aria-pressed={archived}
              onClick={() =>
                handleChangeView(true)
              }
              className={cn(
                "flex items-center justify-center",
                "gap-1.5 rounded-md px-2 py-2",
                "text-xs font-medium",
                "transition-colors",

                archived
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Archive className="size-3.5" />

              Archived
            </button>
          </div>


          {/* History heading */}

          <div
            className="mb-2 flex items-center
                       justify-between px-2"
          >
            <span
              className="text-xs font-medium
                         text-muted-foreground"
            >
              Conversations
            </span>

            <Button
              variant="ghost"
              size="icon"
              title="Refresh conversations"
              aria-label="Refresh conversations"
              disabled={chats.isFetching}
              onClick={() => void chats.refetch()}
              className="size-7"
            >
              <RefreshCw
                className={cn(
                  "size-3.5",

                  chats.isFetching &&
                    "animate-spin"
                )}
              />
            </Button>
          </div>

        </>
      )}


      {/* Scrollable conversation history */}

      <div
        className="min-h-0 flex-1 space-y-4
                   overflow-y-auto pb-3"
      >

        {/* Initial loading */}

        {chats.isLoading && (
          <div className="flex justify-center p-4">
            <LoaderCircle
              className="size-4 animate-spin
                         text-muted-foreground"
            />
          </div>
        )}


        {/* Loading error */}

        {chats.isError && (
          <button
            type="button"
            onClick={() => void chats.refetch()}
            className="w-full rounded-lg p-3
                       text-xs text-destructive
                       hover:bg-destructive/10"
          >
            {collapsed ? (
              <RefreshCw className="mx-auto size-4" />
            ) : (
              "Unable to load conversations. Retry"
            )}
          </button>
        )}


        {/* Empty state */}

        {!collapsed &&
          !chats.isLoading &&
          !chats.isError &&
          groups.length === 0 && (
            <div
              className="px-3 py-5 text-center
                         text-xs text-muted-foreground"
            >
              {normalizedSearch
                ? chats.hasNextPage
                  ? "No matches in loaded conversations."
                  : "No matching conversations."

                : archived
                  ? "No archived conversations."
                  : "No conversations yet."
              }
            </div>
          )
        }


        {/* Conversation groups */}

        {groups.map((group) => (
          <section
            key={group.label}
            className="space-y-1"
          >

            {!collapsed && (
              <h3
                className="mb-2 flex items-center
                           gap-2 px-2 text-xs
                           font-medium
                           text-muted-foreground"
              >
                {group.label === "Pinned" && (
                  <Pin className="size-3.5 text-primary" />
                )}

                {group.label}
              </h3>
            )}


            {group.chats.map((chat) => (
              <ChatHistoryItem
                key={chat.id}
                chat={chat}
                collapsed={collapsed}
                busy={updateChat.isPending}
                onNavigate={onNavigate}

                onRename={(chat) =>
                  setAction({
                    type: "rename",
                    chat,
                  })
                }

                onDelete={(chat) =>
                  setAction({
                    type: "delete",
                    chat,
                  })
                }

                onTogglePin={(chat) =>
                  void handleTogglePin(chat)
                }

                onToggleArchive={(chat) =>
                  void handleToggleArchive(chat)
                }
              />
            ))}

          </section>
        ))}


        {/* Pagination */}

        {chats.hasNextPage && (
          <Button
            variant="ghost"
            disabled={chats.isFetching}
            onClick={() =>
              void chats.fetchNextPage()
            }
            aria-label="Load more conversations"
            title="Load more conversations"
            className="w-full rounded-lg
                       text-xs text-muted-foreground"
          >
            {chats.isFetchingNextPage ? (
              <LoaderCircle
                className="size-4 animate-spin"
              />
            ) : (
              <ChevronDown className="size-4" />
            )}

            {!collapsed && (
              chats.isFetchingNextPage
                ? "Loading..."
                : "Load more"
            )}
          </Button>
        )}

      </div>


      {/* Rename and delete dialogs */}

      {action && (
        <ChatActionDialog
          key={`${action.type}-${action.chat.id}`}
          action={action}
          onClose={() => setAction(null)}
          onDeleted={leaveConversation}
        />
      )}

    </div>
  )
}