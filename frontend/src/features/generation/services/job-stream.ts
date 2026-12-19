import { readSSEStream } from "@/shared/api/sse-client"

import { jobApi } from "../api/job-api"

import {
  isTerminalJobStatus,
  type JobStatusEvent,
  type JobTextEvent,
  type JobStreamErrorEvent,
  type JobStreamHandlers,
} from "../types/job-event-types"


export async function streamJob(
  jobId: string,
  handlers: JobStreamHandlers = {},
  signal?: AbortSignal
): Promise<JobStatusEvent | null> {
  let terminalEvent: JobStatusEvent | null = null

  try {
    const response = await jobApi.openEvents(
      jobId,
      signal
    )

    await readSSEStream(response, (event) => {
      switch (event.event) {
        case "status": {
          const data = JSON.parse(
            event.data
          ) as JobStatusEvent

          if (data.job_id !== jobId) {
            throw new Error("Unexpected job ID.")
          }

          handlers.onStatus?.(data)

          if (isTerminalJobStatus(data.status)) {
            terminalEvent = data

            if (data.status === "COMPLETED") {
              handlers.onComplete?.(data)
            }

            if (data.status === "FAILED") {
              handlers.onError?.(
                new Error(
                  data.error_message ??
                    "AI generation failed."
                )
              )
            }

            // Stop reading after a terminal status.
            return false
          }

          break
        }

        case "text": {
          const data = JSON.parse(
            event.data
          ) as JobTextEvent

          if (data.job_id !== jobId) {
            throw new Error("Unexpected job ID.")
          }

          if (typeof data.text !== "string") {
            throw new Error("Invalid text event.")
          }

          handlers.onText?.(data)

          break
        }

        case "stream_error": {
          const data = JSON.parse(
            event.data
          ) as JobStreamErrorEvent

          throw new Error(
            data.detail ??
              data.message ??
              "Generation stream failed."
          )
        }

        default:
          break
      }

      return true
    })

    if (signal?.aborted) {
      return null
    }

    if (!terminalEvent) {
      throw new Error(
        "Connection closed before generation finished."
      )
    }

    return terminalEvent
  } catch (error) {
    if (signal?.aborted) {
      return null
    }

    const streamError =
      error instanceof Error
        ? error
        : new Error("Unknown streaming error.")

    handlers.onError?.(streamError)

    throw streamError
  }
}