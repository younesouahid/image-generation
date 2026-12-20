import {
  Sparkles,
  Radio,
  LoaderCircle,
} from "lucide-react"

import { MessageMarkdown } from "./MessageMarkdown"

import type {
  StreamConnectionState,
} from "@/features/generation/hooks/use-job-stream"


interface StreamingMessageProps {
  text: string

  connection: StreamConnectionState
}


export function StreamingMessage({
  text,
  connection,
}: StreamingMessageProps) {

  const isConnected =
    connection === "connected"


  const label =
    connection === "connected"
      ? "Live"
      : connection === "reconnecting"
        ? "Reconnecting..."
        : connection === "fallback"
          ? "Waiting for final response"
          : connection === "finished"
            ? "Finalizing response..."
            : "Connecting..."


  return (
    <div
      className="flex items-start gap-3 sm:gap-4"
    >

      {/* Assistant avatar */}

      <div
        className="flex size-9 shrink-0
                   items-center justify-center
                   rounded-xl bg-primary/10"
      >
        <Sparkles className="size-5 text-primary" />
      </div>


      {/* Streaming response */}

      <div className="min-w-0 flex-1 space-y-3">

        <div
          className="flex flex-wrap items-center
                     justify-between gap-2"
        >
          <p className="text-sm font-semibold">
            Qwen
          </p>

          <div
            className="flex items-center gap-1.5
                       text-xs text-muted-foreground"
          >
            {isConnected ? (
              <Radio
                className="size-3.5 text-green-500"
              />
            ) : (
              <LoaderCircle
                className="size-3.5 animate-spin
                           text-primary"
              />
            )}

            {label}
          </div>
        </div>


        {/* Live Markdown content */}

        <MessageMarkdown content={text} />


        {/* Animated typing cursor */}

        {isConnected && (
          <span
            aria-hidden="true"
            className="inline-block h-4 w-1.5
                       rounded-sm bg-primary
                       motion-safe:animate-pulse"
          />
        )}

      </div>

    </div>
  )
}