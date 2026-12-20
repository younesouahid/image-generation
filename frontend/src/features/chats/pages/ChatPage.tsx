import {
  useParams,
  useLocation,
  useNavigate,
} from "react-router-dom"
import {
  LoaderCircle,
  AlertCircle,
  Archive,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import { getErrorMessage } from "@/shared/api/api-error"

import { useMessages } from "@/features/messages/hooks/use-messages"

import { MessageList } from "@/features/messages/components/MessageList"

import {
  PromptComposer,
  type PromptDraft,
} from "@/features/messages/components/PromptComposer"

import { useGeneration } from "@/features/generation/hooks/use-generation"

import { GenerationStatus } from "@/features/generation/components/GenerationStatus"

import { useChat } from "../hooks/use-chats"


export function ChatPage() {

  const { chatId } = useParams<{
    chatId: string
  }>()

  const currentChatId = chatId ?? ""

  const location = useLocation()

const navigate = useNavigate()

const draft = (
  location.state as {
    promptDraft?: PromptDraft
  } | null
)?.promptDraft

  const chat = useChat(currentChatId)

  const messages = useMessages(currentChatId)

  const generation = useGeneration(currentChatId)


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

  const hasFinalMessage = Boolean(
  generation.outputMessageId &&
    messages.data?.some(
      (message) =>
        message.id === generation.outputMessageId
    )
)

const liveText =
  generation.isBusy && !hasFinalMessage
    ? generation.streamingText
    : ""




  return (
    <section
      className="flex h-full min-h-0 flex-col"
    >

      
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
              className="size-6 animate-spin
                         text-primary"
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
  streamingText={liveText}
  streamConnection={
    generation.streamConnection
  }
/>

        )}
      </div>


      {/* ============================= */}
      {/* Bottom composer area */}
      {/* ============================= */}

      {/* Bottom composer area */}

<div
  className="shrink-0
             border-t border-border
             bg-background px-4 py-2 sm:px-8"
>
  <div
    className="mx-auto w-full
               max-w-5xl space-y-2"
  >

          {/* Active generation status */}

          {generation.isBusy && (
            <GenerationStatus
  job={generation.job}
  error={generation.jobError}
  isSending={generation.isSending}
  isCancelling={generation.isCancelling}
  streamConnection={
    generation.streamConnection
  }
  onCancel={generation.cancelGeneration}
  onRetry={generation.retryStatus}
/>
          )}


          {/* Archived conversations are read-only */}

          {conversation.is_archived ? (

            <div
              className="flex items-center
                         justify-center gap-2
                         rounded-xl bg-muted p-4
                         text-sm text-muted-foreground"
            >
              <Archive className="size-4" />

              Restore this conversation to send messages.
            </div>

          ) : (

            <PromptComposer
  key={conversation.id}
  initialMode={mode}
  initialDraft={draft}
  disabled={
    generation.isBusy ||
    messages.isLoading ||
    Boolean(
      messages.isError && !messages.data
    )
  }
  isSending={generation.isSending}
  onSend={async (data) => {

    await generation.sendMessage(data)

    // Remove the reused draft after successful submission.
    if (
      draft &&
      window.location.pathname ===
        `/app/chat/${conversation.id}`
    ) {
      navigate(
        location.pathname,
        {
          replace: true,
          state: null,
        }
      )
    }
  }}
/>

          )}

        </div>
      </div>

    </section>
  )
}