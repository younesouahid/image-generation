interface PaginationParams {
  limit: number
  offset: number
}

interface ChatListParams extends PaginationParams {
  archived: boolean
}

export function getQueryKeys(sessionVersion: number) {
  const scope = ["session", sessionVersion] as const

  return {
    users: {
      all: [...scope, "users"] as const,

      profile: [...scope, "users", "me"] as const,
    },

    settings: {
      all: [...scope, "settings"] as const,
    },

    chats: {
      all: [...scope, "chats"] as const,

      lists: [...scope, "chats", "list"] as const,

      list: (params: ChatListParams) =>
        [...scope, "chats", "list", params] as const,

      detail: (chatId: string) =>
        [...scope, "chats", "detail", chatId] as const,
    },

    messages: {
      all: [...scope, "messages"] as const,

      conversation: (chatId: string) =>
        [...scope, "messages", "chat", chatId] as const,

      list: (
        chatId: string,
        params: PaginationParams
      ) =>
        [
          ...scope,
          "messages",
          "chat",
          chatId,
          params,
        ] as const,

      detail: (messageId: string) =>
        [
          ...scope,
          "messages",
          "detail",
          messageId,
        ] as const,
    },

    jobs: {
      all: [...scope, "jobs"] as const,

      detail: (jobId: string) =>
        [...scope, "jobs", "detail", jobId] as const,
    },

    images: {
      all: [...scope, "images"] as const,

      lists: [...scope, "images", "list"] as const,

      list: (params: PaginationParams) =>
        [...scope, "images", "list", params] as const,

      detail: (imageId: string) =>
        [...scope, "images", "detail", imageId] as const,
    },
  }
}