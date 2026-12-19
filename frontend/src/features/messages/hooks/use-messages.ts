import { useQuery } from "@tanstack/react-query"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { getQueryKeys } from "@/shared/query/query-keys"

import type {
  MessageResponse,
} from "@/shared/api/api-types"

import { messageApi } from "../api/message-api"


const PAGE_SIZE = 50


async function fetchAllMessages(
  chatId: string,
  signal: AbortSignal
): Promise<MessageResponse[]> {
  const messages = new Map<string, MessageResponse>()

  let offset = 0

  while (true) {
    signal.throwIfAborted()

    const page = await messageApi.getMessages(
      chatId,
      {
        limit: PAGE_SIZE,
        offset,
      }
    )

    signal.throwIfAborted()

    const previousSize = messages.size

    for (const message of page) {
      messages.set(message.id, message)
    }

    if (page.length < PAGE_SIZE) {
      break
    }

    if (messages.size === previousSize) {
      throw new Error(
        "Message pagination did not advance."
      )
    }

    offset += page.length
  }

  return [...messages.values()]
}


export function useMessages(chatId: string) {
  const user = useAuthStore(
    (state) => state.user
  )

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useQuery({
    queryKey: [
      ...keys.messages.conversation(chatId),
      "all",
    ],

    queryFn: ({ signal }) =>
      fetchAllMessages(chatId, signal),

    enabled: Boolean(user && chatId),

    staleTime: 10_000,
  })
}