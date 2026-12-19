import { useInfiniteQuery } from "@tanstack/react-query"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { getQueryKeys } from "@/shared/query/query-keys"

import { chatApi } from "../api/chat-api"


const PAGE_SIZE = 50


export function useInfiniteChats(archived = false) {
  const user = useAuthStore(
    (state) => state.user
  )

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useInfiniteQuery({
    queryKey: [
      ...keys.chats.lists,
      "infinite",
      {
        archived,
        limit: PAGE_SIZE,
      },
    ],

    initialPageParam: 0,

    queryFn: ({ pageParam }) =>
      chatApi.getChats({
        archived,
        limit: PAGE_SIZE,
        offset: pageParam,
      }),

    getNextPageParam: (
      lastPage,
      allPages
    ) => {
      if (lastPage.length < PAGE_SIZE) {
        return undefined
      }

      return allPages.length * PAGE_SIZE
    },

    enabled: Boolean(user),
  })
}