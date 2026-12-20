import { useEffect, useState } from "react"

import { useQueryClient } from "@tanstack/react-query"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { getQueryKeys } from "@/shared/query/query-keys"

import { streamJob } from "../services/job-stream"

import {
  isTerminalJobStatus,
  type JobStatusEvent,
} from "../types/job-event-types"


export type StreamConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "fallback"
  | "finished"


interface StreamSnapshot {
  key: string

  connection: StreamConnectionState

  text: string

  status: JobStatusEvent | null
}


const MAX_RECONNECT_ATTEMPTS = 4


// Interruptible delay between reconnection attempts.
function wait(
  milliseconds: number,
  signal: AbortSignal
): Promise<void> {
  return new Promise((resolve) => {

    if (signal.aborted) {
      resolve()
      return
    }

    function finish() {
      window.clearTimeout(timer)

      signal.removeEventListener(
        "abort",
        finish
      )

      resolve()
    }

    const timer = window.setTimeout(
      finish,
      milliseconds
    )

    signal.addEventListener(
      "abort",
      finish,
      { once: true }
    )
  })
}


export function useJobStream(
  jobId: string | null,
  sessionVersion: number
) {
  const queryClient = useQueryClient()

  const [snapshot, setSnapshot] =
    useState<StreamSnapshot | null>(null)

  const streamKey = jobId
    ? `${sessionVersion}:${jobId}`
    : null


  useEffect(() => {

    if (!jobId || !streamKey) {
      return
    }

    const currentJobId = jobId

    const currentKey = streamKey

    const controller = new AbortController()

    const signal = controller.signal

    const keys = getQueryKeys(sessionVersion)

    let reconnectAttempts = 0


    // Update only the currently active stream.
    function update(
      changes: Partial<
        Omit<StreamSnapshot, "key">
      >
    ) {

      if (
        signal.aborted ||
        useAuthStore.getState().sessionVersion !==
          sessionVersion
      ) {
        return
      }

      setSnapshot((previous) => {

        if (signal.aborted) {
          return previous
        }

        const current: StreamSnapshot =
          previous?.key === currentKey
            ? previous
            : {
                key: currentKey,
                connection: "connecting",
                text: "",
                status: null,
              }

        return {
          ...current,
          ...changes,
        }
      })
    }


    // Connect and reconnect to the SSE endpoint.
    async function connect() {

      while (!signal.aborted) {

        try {
          const terminal = await streamJob(
            currentJobId,
            {

              onStatus: (event) => {
                update({
                  status: event,

                  connection:
                    isTerminalJobStatus(event.status)
                      ? "finished"
                      : "connected",
                })

                // Synchronize the authoritative job query.
                void queryClient.invalidateQueries({
                  queryKey:
                    keys.jobs.detail(currentJobId),
                })
              },


              onText: (event) => {
                update({
                  connection: "connected",

                  // Backend text is cumulative.
                  text: event.text,
                })
              },

            },

            signal
          )


          if (signal.aborted) {
            return
          }


          if (terminal) {
            update({
              connection: "finished",
            })

            return
          }


          throw new Error(
            "The generation stream closed unexpectedly."
          )

        } catch (error) {

          if (signal.aborted) {
            return
          }

          reconnectAttempts++

          if (
            reconnectAttempts >
            MAX_RECONNECT_ATTEMPTS
          ) {
            update({
              connection: "fallback",
            })

            console.warn(
              "SSE unavailable. Continuing with polling.",
              error
            )

            return
          }


          update({
            connection: "reconnecting",
          })


          // 1s, 2s, 4s, 8s
          const delay = Math.min(
            1000 * 2 ** (reconnectAttempts - 1),
            8000
          )


          await wait(delay, signal)
        }
      }
    }


    void connect()


    // Disconnect when switching jobs or conversations.
    return () => {
      controller.abort()
    }

  }, [
    jobId,
    streamKey,
    sessionVersion,
    queryClient,
  ])


  // Never return text belonging to another job.
  const current =
    snapshot?.key === streamKey
      ? snapshot
      : null


  const connection: StreamConnectionState =
    !jobId
      ? "idle"
      : current?.connection ?? "connecting"


  return {
    connection,

    text: current?.text ?? "",

    status: current?.status ?? null,
  }
}