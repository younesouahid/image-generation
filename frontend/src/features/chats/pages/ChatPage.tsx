import { useParams } from "react-router-dom"

import {
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Sparkles,
  MessageSquare,
  ImagePlus,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import { getErrorMessage } from "@/shared/api/api-error"

import { useMessages } from "@/features/messages/hooks/use-messages"

import { MessageList } from "@/features/messages/components/MessageList"
import { useChat } from "../hooks/use-chats"


export function ChatPage() {

  const { chatId } = useParams<{
    chatId: string
  }>()

  const chat = useChat(chatId ?? "")

  const messages = useMessages(chatId ?? "")


  // =============================
  // CONVERSATION LOADING
  // =============================

  if (chat.isLoading) {
    return (
      <div
        className="flex h-full items-center
                   justify-center"
      >
        <LoaderCircle
          className="size-6 animate-spin text-primary"
        />
      </div>
    )
  }


  // =============================
  // CONVERSATION ERROR
  // =============================

  if (chat.isError || !chat.data) {
    return (
      <div
        className="flex h-full flex-col
                   items-center justify-center
                   gap-4 p-6 text-center"
      >
        <AlertCircle
          className="size-10 text-destructive"
        />

        <h2 className="text-lg font-semibold">
          Unable to load conversation
        </h2>

        <p className="text-sm text-muted-foreground">
          {chat.error
            ? getErrorMessage(chat.error)
            : "Conversation unavailable."}
        </p>

        <Button
          variant="outline"
          onClick={() => void chat.refetch()}
        >
          Try again
        </Button>

      </div>
    )
  }


  const conversation = chat.data

  const mode = conversation.mode


  const ModeIcon =
    mode === "IMAGE"
      ? ImagePlus
      : mode === "CHAT"
        ? MessageSquare
        : Sparkles


  const modeLabel =
    mode === "IMAGE"
      ? "Image generation"
      : mode === "CHAT"
        ? "Chat"
        : "Auto"


  return (
    <section
      className="flex h-full min-h-0 flex-col"
    >

      {/* ============================= */}
      {/* Conversation header */}
      {/* ============================= */}

      <div
        className="flex shrink-0 items-center
                   justify-between gap-4
                   border-b border-border
                   px-4 py-3 sm:px-6"
      >

        <div className="min-w-0">
          <h1
            className="truncate text-sm
                       font-semibold sm:text-base"
          >
            {conversation.title}
          </h1>

          <p
            className="mt-1 text-xs
                       text-muted-foreground"
          >
            {messages.data?.length ?? 0} messages
          </p>
        </div>


        <div className="flex shrink-0 items-center gap-2">

          {/* AI mode */}

          <div
            className="flex items-center gap-2
                       rounded-lg bg-primary/10
                       px-3 py-2 text-xs
                       font-medium text-primary"
          >
            <ModeIcon className="size-3.5" />

            {modeLabel}
          </div>


          {/* Refresh messages */}

          <Button
            variant="ghost"
            size="icon"
            disabled={messages.isFetching}
            title="Refresh messages"
            aria-label="Refresh messages"
            onClick={() => void messages.refetch()}
            className="rounded-lg"
          >
            <RefreshCw
              className={
                messages.isFetching
                  ? "size-4 animate-spin"
                  : "size-4"
              }
            />
          </Button>

        </div>

      </div>


      {/* ============================= */}
      {/* Message history */}
      {/* ============================= */}

      <div
        className="flex min-h-0 flex-1
                   flex-col overflow-hidden"
      >

        {messages.isLoading ? (

          <div
            className="flex flex-1 items-center
                       justify-center"
          >
            <LoaderCircle
              className="size-6 animate-spin text-primary"
            />
          </div>

        ) : messages.isError && !messages.data ? (

          <div
            className="flex flex-1 flex-col
                       items-center justify-center
                       gap-4 p-6 text-center"
          >
            <AlertCircle
              className="size-8 text-destructive"
            />

            <h2 className="font-medium">
              Unable to load messages
            </h2>

            <p
              className="text-sm text-muted-foreground"
            >
              {getErrorMessage(messages.error)}
            </p>

            <Button
              variant="outline"
              onClick={() => void messages.refetch()}
            >
              Try again
            </Button>
          </div>

        ) : (

          <MessageList
            key={conversation.id}
            messages={messages.data ?? []}
            mode={mode}
          />

        )}

      </div>


      {/* Composer will be added in Phase 6.2 */}

    </section>
  )
}