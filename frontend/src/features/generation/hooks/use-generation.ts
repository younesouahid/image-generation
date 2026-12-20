import { useEffect } from "react"

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { toast } from "sonner"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { messageApi } from "@/features/messages/api/message-api"

import { getQueryKeys } from "@/shared/query/query-keys"

import { getErrorMessage } from "@/shared/api/api-error"

import type {
  MessageCreate,
} from "@/shared/api/api-types"

import { jobApi } from "../api/job-api"

import { useGenerationStore } from "../store/generation-store"

import { isTerminalJobStatus } from "../types/job-event-types"

import { useJobStream } from "./use-job-stream"


export function useGeneration(chatId: string) {

  const queryClient = useQueryClient()

  const user = useAuthStore(
    (state) => state.user
  )

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const scope =
    user && chatId
      ? `${user.id}:${chatId}`
      : ""

  const keys = getQueryKeys(sessionVersion)


  // Track the current conversation job.
  const jobId = useGenerationStore(
    (state) => state.jobs[scope] ?? null
  )

  const isSending = useGenerationStore(
    (state) =>
      state.submitting[scope] ?? false
  )

  const stream = useJobStream(
  jobId,
  sessionVersion
)


  // =============================
  // JOB STATUS POLLING
  // =============================

  const jobQuery = useQuery({
    queryKey: keys.jobs.detail(jobId ?? ""),

    queryFn: () =>
      jobApi.getJob(jobId!),

    enabled: Boolean(user && jobId),

    staleTime: 0,

    refetchInterval: (query) => {
  const status = query.state.data?.status

  if (
    status &&
    isTerminalJobStatus(status)
  ) {
    return false
  }

  if (query.state.status === "error") {
    return 5000
  }

  // SSE drives the live updates.
  // Keep slower polling as a safety net.
  if (stream.connection === "connected") {
    return 5000
  }

  // Faster polling when SSE is unavailable.
  return 1000
},

    refetchIntervalInBackground: true,
  })


  // =============================
  // SEND MESSAGE
  // =============================

  async function sendMessage(
    data: MessageCreate
  ): Promise<void> {

    if (!scope || !chatId) {
      throw new Error(
        "Conversation or session unavailable."
      )
    }

    const store = useGenerationStore.getState()

    if (!store.startSubmission(scope)) {
      throw new Error(
        "Another generation is already active."
      )
    }

    try {
      const accepted =
        await messageApi.createMessage(
          chatId,
          data
        )

      store.rememberJob(
        scope,
        accepted.job_id
      )

      if (
        useAuthStore.getState().sessionVersion ===
        sessionVersion
      ) {
        void queryClient.invalidateQueries({
          queryKey:
            keys.messages.conversation(chatId),
        })

        void queryClient.invalidateQueries({
          queryKey: keys.chats.lists,
        })
      }

    } finally {
      store.endSubmission(scope)
    }
  }


  // =============================
  // CANCEL GENERATION
  // =============================

  const cancelMutation = useMutation({
    mutationFn: (id: string) =>
      jobApi.cancelJob(id),

    onSuccess: async (_, id) => {
      await queryClient.invalidateQueries({
        queryKey: keys.jobs.detail(id),
      })
    },

    onError: (error, id) => {
      toast.error(getErrorMessage(error))

      void queryClient.invalidateQueries({
        queryKey: keys.jobs.detail(id),
      })
    },
  })


  function cancelGeneration() {
    if (
      jobId &&
      jobQuery.data?.status === "QUEUED" &&
      !cancelMutation.isPending
    ) {
      cancelMutation.mutate(jobId)
    }
  }


  // =============================
  // GENERATION COMPLETION
  // =============================

  const status = jobQuery.data?.status

  const errorMessage =
    jobQuery.data?.error_message


  useEffect(() => {

    if (
      !scope ||
      !jobId ||
      !status ||
      !isTerminalJobStatus(status)
    ) {
      return
    }

    const currentJobId = jobId

    const currentKeys =
      getQueryKeys(sessionVersion)


    async function finalizeGeneration() {

      if (
        useAuthStore.getState().sessionVersion !==
        sessionVersion
      ) {
        return
      }

      try {
        await Promise.all([

          queryClient.invalidateQueries({
            queryKey:
              currentKeys.messages.conversation(
                chatId
              ),
          }),

          queryClient.invalidateQueries({
            queryKey: currentKeys.chats.lists,
          }),

          queryClient.invalidateQueries({
            queryKey: currentKeys.images.all,
          }),

        ])

      } finally {
        const removed =
          useGenerationStore
            .getState()
            .forgetJob(scope, currentJobId)

        if (
          removed &&
          useAuthStore.getState().sessionVersion ===
            sessionVersion
        ) {
          if (status === "FAILED") {
            toast.error(
              errorMessage ??
                "AI generation failed."
            )
          }

          if (status === "CANCELLED") {
            toast.info(
              "Generation cancelled."
            )
          }
        }
      }
    }

    void finalizeGeneration()

  }, [
    chatId,
    scope,
    jobId,
    status,
    errorMessage,
    sessionVersion,
    queryClient,
  ])


  return {
  jobId,

  job: jobQuery.data,

  jobError:
    stream.connection === "connected"
      ? null
      : jobQuery.error,

  streamingText: stream.text,

  streamConnection: stream.connection,

  outputMessageId:
    jobQuery.data?.output_message_id ??
    stream.status?.output_message_id ??
    null,

  isSending,

  isBusy: Boolean(jobId || isSending),

  isCancelling: cancelMutation.isPending,

  sendMessage,

  cancelGeneration,

  retryStatus: () => {
    if (jobId) {
      void jobQuery.refetch()
    }
  },
}
}