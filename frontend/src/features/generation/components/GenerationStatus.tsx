import {
  Sparkles,
  LoaderCircle,
  Clock3,
  ImagePlus,
  AlertCircle,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import type {
  GenerationJobResponse,
} from "@/shared/api/api-types"

import { getErrorMessage } from "@/shared/api/api-error"

import type {
  StreamConnectionState,
} from "../hooks/use-job-stream"


interface GenerationStatusProps {
  job?: GenerationJobResponse

  error?: unknown

  isSending: boolean

  isCancelling: boolean

  streamConnection?: StreamConnectionState

  onCancel: () => void

  onRetry: () => void
}


export function GenerationStatus({
  job,
  error,
  isSending,
  isCancelling,
  streamConnection = "idle",
  onCancel,
  onRetry,
}: GenerationStatusProps) {

  if (error) {
    return (
      <div
        className="flex items-center gap-3
                   rounded-xl border
                   border-destructive/20
                   bg-destructive/5 p-3"
      >
        <AlertCircle
          className="size-5 shrink-0
                     text-destructive"
        />

        <div className="min-w-0 flex-1">

          <p className="text-sm font-medium">
            Connection interrupted
          </p>

          <p
            className="mt-1 text-xs
                       text-muted-foreground"
          >
            {getErrorMessage(error)}
          </p>

        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
        >
          Retry
        </Button>

      </div>
    )
  }


  let title = "Preparing your request..."

  let description =
    "Connecting to the generation worker."

  let Icon = Sparkles


  if (isSending) {
    title = "Sending message..."

    description = "Submitting your request."
  }


  if (job?.status === "QUEUED") {
    title = "Waiting in queue"

    description =
      "Your request will start when the GPU is available."

    Icon = Clock3
  }


  if (job?.status === "PROCESSING") {

    if (job.type === "IMAGE") {
      title = "Generating your image..."

      description =
        "Qwen Image is creating your visual."

      Icon = ImagePlus

    } else if (job.type === "CHAT") {
      title = "Generating response..."

      description =
        "Qwen is working on your request."

    } else {
      title = "Analyzing your request..."

      description =
        "Selecting the appropriate AI model."
    }
  }


  if (
    job?.status === "COMPLETED" ||
    job?.status === "FAILED" ||
    job?.status === "CANCELLED"
  ) {
    title = "Updating conversation..."

    description = "Refreshing message history."
  }


  return (
    <div
      role="status"
      className="flex items-center gap-3
                 rounded-xl border border-border
                 bg-card p-3"
    >

      <div
        className="flex size-10 shrink-0
                   items-center justify-center
                   rounded-xl bg-primary/10"
      >
        <Icon className="size-5 text-primary" />
      </div>


      <div className="min-w-0 flex-1">

        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">
            {title}
          </p>

          <LoaderCircle
            className="size-3.5 animate-spin
                       text-primary"
          />
        </div>

        <p
          className="mt-1 text-xs
                     text-muted-foreground"
        >
          {description}
        </p>

        {streamConnection === "reconnecting" && (
  <p className="mt-1 text-xs text-amber-500">
    Reconnecting to the live stream...
  </p>
)}

{streamConnection === "fallback" && (
  <p className="mt-1 text-xs text-muted-foreground">
    Live streaming unavailable. Monitoring the job.
  </p>
)}

      </div>


      {job?.status === "QUEUED" && (
        <Button
          variant="ghost"
          size="icon"
          disabled={isCancelling}
          onClick={onCancel}
          title="Cancel generation"
          aria-label="Cancel generation"
          className="rounded-lg text-muted-foreground"
        >
          {isCancelling ? (
            <LoaderCircle
              className="size-4 animate-spin"
            />
          ) : (
            <X className="size-4" />
          )}
        </Button>
      )}

    </div>
  )
}