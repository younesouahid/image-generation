import {
  useParams,
  useLocation,
  useNavigate,
  Navigate,
} from "react-router-dom"

import {
  AlertCircle,
  Loader2,
  Archive,
  RefreshCw,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import { useChat } from
  "@/features/chats/hooks/use-chats"

import { useMessages } from
  "@/features/messages/hooks/use-messages"

import { useGeneration } from
  "@/features/generation/hooks/use-generation"

import { useSettings } from
  "@/features/settings/hooks/use-settings"

import { MessageList } from
  "@/features/messages/components/MessageList"

import { PromptComposer } from
  "@/features/messages/components/PromptComposer"

import type { PromptDraft } from
  "@/features/messages/components/PromptComposer"

import { getErrorMessage } from
  "@/shared/api/api-error"


export function ChatPage() {
  const { chatId } = useParams()

  const location = useLocation()
  const navigate = useNavigate()

  const currentChatId = chatId ?? ""

  // Queries and generation hooks

  const chat = useChat(currentChatId)

  const messages = useMessages(currentChatId)

  const generation = useGeneration(currentChatId)

  const settings = useSettings()

  // Gallery prompt reuse

  const draft = (
    location.state as {
      promptDraft?: PromptDraft
    } | null
  )?.promptDraft

  // Saved generation preferences

  const defaultDraft: PromptDraft | undefined =
    settings.data
      ? {
          content: "",
          width: settings.data.default_width,
          height: settings.data.default_height,
          prompt_enhancement:
            settings.data.prompt_enhancement,
        }
      : undefined

  // Invalid conversation ID

  if (!chatId) {
    return <Navigate to="/app" replace />
  }

  // Conversation loading

  if (chat.isPending) {
    return (
      <div className="
        flex h-full items-center justify-center
      ">
        <div className="
          flex items-center gap-3
          text-sm text-muted-foreground
        ">
          <Loader2 className="
            size-5 animate-spin text-primary
          "/>

          Loading conversation...
        </div>
      </div>
    )
  }

  // Conversation error

  if (chat.isError && !chat.data) {
    return (
      <div className="
        flex h-full flex-col
        items-center justify-center
        px-6 text-center
      ">
        <AlertCircle className="
          mb-4 size-10 text-destructive
        "/>

        <h2 className="text-lg font-semibold">
          Unable to load conversation
        </h2>

        <p className="
          mt-2 max-w-md text-sm
          text-muted-foreground
        ">
          {getErrorMessage(chat.error)}
        </p>

        <div className="mt-6 flex gap-3">
          <Button
            variant="outline"
            onClick={() => navigate("/app")}
          >
            Back to workspace
          </Button>

          <Button onClick={() => chat.refetch()}>
            <RefreshCw className="mr-2 size-4" />
            Retry
          </Button>
        </div>
      </div>
    )
  }

  const conversation = chat.data

  if (!conversation) {
    return <Navigate to="/app" replace />
  }

  const mode = conversation.mode

  // Prevent duplicate streamed and persisted messages

  const hasFinalMessage = Boolean(
    generation.outputMessageId &&
    messages.data?.some(
      (message) =>
        message.id === generation.outputMessageId
    )
  )

  // Prefer the generation job's settings snapshot.
  // Fall back to the user's current preferences.

  const streamingEnabled =
  settings.data?.streaming_enabled ?? true

  const liveText =
    streamingEnabled &&
    generation.isBusy &&
    !hasFinalMessage
      ? generation.streamingText
      : ""

  const isQueued =
    generation.job?.status === "QUEUED"

  const isImageGeneration =
    generation.job?.type === "IMAGE"

  return (
    <div className="
  flex h-full w-full min-h-0 min-w-0
  flex-col overflow-hidden
">

      {/* Conversation messages */}

      <div className="
        flex min-h-0 flex-1
        flex-col overflow-hidden
      ">
        {messages.isPending ? (
          <div className="
            flex flex-1 items-center
            justify-center
          ">
            <div className="
              flex items-center gap-3
              text-sm text-muted-foreground
            ">
              <Loader2 className="
                size-5 animate-spin text-primary
              "/>

              Loading messages...
            </div>
          </div>
        ) : messages.isError && !messages.data ? (
          <div className="
            flex flex-1 flex-col
            items-center justify-center
            px-6 text-center
          ">
            <AlertCircle className="
              mb-4 size-8 text-destructive
            "/>

            <h2 className="font-semibold">
              Unable to load messages
            </h2>

            <p className="
              mt-2 text-sm text-muted-foreground
            ">
              {getErrorMessage(messages.error)}
            </p>

            <Button
              variant="outline"
              className="mt-5"
              onClick={() => messages.refetch()}
            >
              <RefreshCw className="mr-2 size-4" />
              Retry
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

      {/* Conversation footer */}

      <footer className="
  shrink-0 border-t border-border
  bg-background px-3 pt-2
  pb-[max(0.5rem,env(safe-area-inset-bottom))]
  sm:px-8
">
        <div className="
          mx-auto w-full max-w-5xl space-y-2
        ">

          {/* Generation status */}

          {generation.isBusy && (
            <div className="
              flex flex-wrap items-center
              justify-between gap-2
              rounded-xl border border-primary/15
              bg-primary/5 px-3 py-2
            ">
              <div className="
                flex min-w-0 items-center gap-2
              ">
                <Loader2 className="
                  size-4 shrink-0 animate-spin
                  text-primary
                "/>

                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {isQueued
                      ? "Waiting in the generation queue..."
                      : isImageGeneration
                        ? "Generating your image..."
                        : "Generating response..."}
                  </p>

                  {generation.streamConnection ===
                    "reconnecting" && (
                    <p className="
                      text-xs text-muted-foreground
                    ">
                      Reconnecting to generation stream...
                    </p>
                  )}

                  {generation.streamConnection ===
                    "fallback" && (
                    <p className="
                      text-xs text-muted-foreground
                    ">
                      Checking generation status...
                    </p>
                  )}
                </div>
              </div>

              {/* Only queued jobs can be cancelled */}

              {isQueued && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={generation.isCancelling}
                  onClick={() =>
                    void generation.cancelGeneration()
                  }
                >
                  {generation.isCancelling ? (
                    <Loader2 className="
                      mr-1 size-4 animate-spin
                    "/>
                  ) : (
                    <X className="mr-1 size-4" />
                  )}

                  Cancel
                </Button>
              )}
            </div>
          )}

          {/* Job status retrieval error */}

          {generation.jobError && (
            <div className="
              flex flex-wrap items-center
              justify-between gap-2
              rounded-xl border border-destructive/20
              bg-destructive/5 px-3 py-2
            ">
              <div className="
                flex items-center gap-2
                text-sm text-destructive
              ">
                <AlertCircle className="size-4" />

                Unable to retrieve generation status.
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  generation.retryStatus()
                }
              >
                <RefreshCw className="mr-1 size-3" />
                Retry
              </Button>
            </div>
          )}

          {/* Archived conversation protection */}

          {conversation.is_archived ? (
            <div className="
              flex items-center justify-center
              gap-2 rounded-xl border border-border
              bg-muted/50 px-4 py-3
              text-sm text-muted-foreground
            ">
              <Archive className="size-4" />

              This conversation is archived.
              Restore it to send new messages.
            </div>
          ) : settings.data ? (

            /* Prompt composer */

            <PromptComposer
              key={conversation.id}
              initialMode={mode}
              initialDraft={draft ?? defaultDraft}
              disabled={
                generation.isBusy ||
                messages.isPending ||
                (messages.isError && !messages.data)
              }
              isSending={generation.isSending}
              onSend={async (data) => {
                await generation.sendMessage(data)

                // Clear gallery reuse draft after
                // the message has been accepted.

                if (
                  draft &&
                  window.location.pathname ===
                    location.pathname
                ) {
                  navigate(location.pathname, {
                    replace: true,
                    state: null,
                  })
                }
              }}
            />

          ) : (

            /* Wait until preferences are loaded */

            <div className="
              flex items-center justify-center
              gap-3 py-4 text-sm
              text-muted-foreground
            ">
              {settings.isPending ? (
                <>
                  <Loader2 className="
                    size-4 animate-spin text-primary
                  "/>

                  Loading preferences...
                </>
              ) : (
                <>
                  <AlertCircle className="
                    size-4 text-destructive
                  "/>

                  <span>
                    Unable to load preferences.
                  </span>

                  <button
                    type="button"
                    className="
                      font-medium text-primary
                      hover:underline
                    "
                    onClick={() => settings.refetch()}
                  >
                    Retry
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </footer>
    </div>
  )
}