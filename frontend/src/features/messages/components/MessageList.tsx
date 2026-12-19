import { useEffect, useRef } from "react"

import {
  Sparkles,
  ImagePlus,
  MessageSquare,
} from "lucide-react"

import type {
  ChatMode,
  MessageResponse,
} from "@/shared/api/api-types"

import { MessageBubble } from "./MessageBubble"


interface MessageListProps {
  messages: MessageResponse[]
  mode: ChatMode
}


export function MessageList({
  messages,
  mode,
}: MessageListProps) {

  const scrollRef = useRef<HTMLDivElement>(null)


  // Scroll to the latest message.
  useEffect(() => {
    const element = scrollRef.current

    if (element) {
      element.scrollTop = element.scrollHeight
    }

  }, [messages.length])


  const Icon =
    mode === "IMAGE"
      ? ImagePlus
      : mode === "CHAT"
        ? MessageSquare
        : Sparkles


  // =============================
  // EMPTY CONVERSATION
  // =============================

  if (messages.length === 0) {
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
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 overflow-y-auto"
    >
      <div
        className="mx-auto w-full max-w-4xl
                   space-y-8 px-4 py-8
                   sm:px-8"
        role="log"
        aria-label="Conversation messages"
      >
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
          />
        ))}
      </div>
    </div>
  )
}