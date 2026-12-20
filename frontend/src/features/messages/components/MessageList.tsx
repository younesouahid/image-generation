import {
  useEffect,
  useRef,
  useState,
} from "react"

import {
  Sparkles,
  ImagePlus,
  MessageSquare,
  ArrowDown,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import type {
  ChatMode,
  MessageResponse,
} from "@/shared/api/api-types"

import type {
  StreamConnectionState,
} from "@/features/generation/hooks/use-job-stream"

import { MessageBubble } from "./MessageBubble"

import { StreamingMessage } from "./StreamingMessage"


interface MessageListProps {
  messages: MessageResponse[]

  mode: ChatMode

  streamingText?: string

  streamConnection?: StreamConnectionState
}


export function MessageList({
  messages,
  mode,
  streamingText = "",
  streamConnection = "idle",
}: MessageListProps) {

  const scrollRef =
    useRef<HTMLDivElement>(null)

  const contentRef =
    useRef<HTMLDivElement>(null)

  const followLatest = useRef(true)

  const [showJumpButton, setShowJumpButton] =
    useState(false)


  const hasContent =
    messages.length > 0 ||
    streamingText.length > 0


  // Determine whether the user is near the bottom.
  function handleScroll() {

    const element = scrollRef.current

    if (!element) return

    const distanceFromBottom =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight

    const nearBottom =
      distanceFromBottom < 100

    followLatest.current = nearBottom

    setShowJumpButton(!nearBottom)
  }


  // Jump to the most recent message.
  function scrollToLatest() {

    const element = scrollRef.current

    if (!element) return

    followLatest.current = true

    element.scrollTop =
      element.scrollHeight

    setShowJumpButton(false)
  }


  // Scroll when messages or streamed text change.
  useEffect(() => {

    const element = scrollRef.current

    if (element && followLatest.current) {

      element.scrollTop =
        element.scrollHeight
    }

  }, [
    messages.length,
    streamingText,
  ])


  // Handle content resizing, including loaded images.
  useEffect(() => {

    const container = scrollRef.current

    const content = contentRef.current

    if (
      !hasContent ||
      !container ||
      !content
    ) {
      return
    }

    const observer = new ResizeObserver(() => {

      if (followLatest.current) {

        container.scrollTop =
          container.scrollHeight
      }
    })

    observer.observe(content)

    return () => {
      observer.disconnect()
    }

  }, [hasContent])


  const Icon =
    mode === "IMAGE"
      ? ImagePlus
      : mode === "CHAT"
        ? MessageSquare
        : Sparkles


  // =============================
  // EMPTY CONVERSATION
  // =============================

  if (!hasContent) {
    return (
      <div
        className="flex min-h-0 flex-1
                   items-center justify-center
                   p-6"
      >

        <div className="max-w-lg text-center">

          <div
            className="mx-auto mb-6 flex size-16
                       items-center justify-center
                       rounded-2xl bg-primary/10"
          >
            <Icon className="size-8 text-primary" />
          </div>

          <h2 className="text-2xl font-semibold">
            {mode === "IMAGE"
              ? "Bring your imagination to life"
              : mode === "CHAT"
                ? "Start a conversation"
                : "What will you create today?"}
          </h2>

          <p
            className="mt-3 text-sm
                       text-muted-foreground"
          >
            {mode === "IMAGE"
              ? "Your generated images will appear here."
              : "Your conversation with Qwen will appear here."}
          </p>

        </div>

      </div>
    )
  }


  // =============================
  // MESSAGE HISTORY
  // =============================

  return (
    <div className="relative min-h-0 flex-1">

      {/* Scrollable messages */}

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto"
      >

        <div
          ref={contentRef}
          className="mx-auto w-full max-w-5xl
                     space-y-6 px-4 py-5
                     sm:px-8"
          role="log"
          aria-label="Conversation messages"
        >

          {/* Persisted messages */}

          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
            />
          ))}


          {/* Live assistant response */}

          {streamingText.length > 0 && (
            <StreamingMessage
              text={streamingText}
              connection={streamConnection}
            />
          )}

        </div>

      </div>


      {/* Jump to latest button */}

      {showJumpButton && (
        <Button
          variant="outline"
          size="sm"
          onClick={scrollToLatest}
          className="absolute bottom-4
                     left-1/2 -translate-x-1/2
                     rounded-full bg-background
                     shadow-md"
        >
          <ArrowDown className="size-4" />

          Jump to latest
        </Button>
      )}

    </div>
  )
}