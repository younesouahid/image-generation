import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { getQueryKeys } from "@/shared/query/query-keys"

import type {
  ChatCreate,
  ChatUpdate,
} from "@/shared/api/api-types"

import { chatApi } from "../api/chat-api"


interface ChatListOptions {
  archived?: boolean
  limit?: number
  offset?: number
}


// Retrieve conversations.
export function useChats(
  options: ChatListOptions = {}
) {
  const user = useAuthStore((state) => state.user)

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  const params = {
    archived: options.archived ?? false,
    limit: options.limit ?? 50,
    offset: options.offset ?? 0,
  }

  return useQuery({
    queryKey: keys.chats.list(params),

    queryFn: () => chatApi.getChats(params),

    enabled: Boolean(user),
  })
}


// Retrieve a single conversation.
export function useChat(chatId: string) {
  const user = useAuthStore((state) => state.user)

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useQuery({
    queryKey: keys.chats.detail(chatId),

    queryFn: () => chatApi.getChat(chatId),

    enabled: Boolean(user && chatId),
  })
}


// Create a conversation.
export function useCreateChat() {
  const queryClient = useQueryClient()

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useMutation({
    mutationFn: (data: ChatCreate) =>
      chatApi.createChat(data),

    onSuccess: async () => {
      if (
        useAuthStore.getState().sessionVersion !== sessionVersion
      ) {
        return
      }

      await queryClient.invalidateQueries({
        queryKey: keys.chats.lists,
      })
    },
  })
}


// Update an existing conversation.
export function useUpdateChat() {
  const queryClient = useQueryClient()

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useMutation({
    mutationFn: ({
      chatId,
      data,
    }: {
      chatId: string
      data: ChatUpdate
    }) => chatApi.updateChat(chatId, data),

    onSuccess: async (_, variables) => {
      if (
        useAuthStore.getState().sessionVersion !== sessionVersion
      ) {
        return
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: keys.chats.lists,
        }),

        queryClient.invalidateQueries({
          queryKey: keys.chats.detail(
            variables.chatId
          ),
        }),
      ])
    },
  })
}


// Delete a conversation.
export function useDeleteChat() {
  const queryClient = useQueryClient()

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useMutation({
    mutationFn: (chatId: string) =>
      chatApi.deleteChat(chatId),

    onSuccess: async (_, chatId) => {
      if (
        useAuthStore.getState().sessionVersion !== sessionVersion
      ) {
        return
      }

      queryClient.removeQueries({
        queryKey: keys.chats.detail(chatId),
      })

      queryClient.removeQueries({
        queryKey: keys.messages.conversation(chatId),
      })

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: keys.chats.lists,
        }),

        queryClient.invalidateQueries({
          queryKey: keys.images.all,
        }),
      ])
    },
  })
}