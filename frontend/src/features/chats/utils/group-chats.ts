import type {
  ChatResponse,
} from "@/shared/api/api-types"


export interface ChatGroup {
  label: string
  chats: ChatResponse[]
}


function getUpdatedTime(
  chat: ChatResponse
): number {
  return Date.parse(chat.updated_at) || 0
}


export function groupChats(
  chats: ChatResponse[],
  archived = false
): ChatGroup[] {

  // Sort by the most recently updated conversation.
  const sorted = [...chats].sort(
    (a, b) =>
      getUpdatedTime(b) - getUpdatedTime(a)
  )


  if (archived) {
    return sorted.length > 0
      ? [
          {
            label: "Archived conversations",
            chats: sorted,
          },
        ]
      : []
  }


  // Local calendar boundaries.
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  const lastWeek = new Date(today)
  lastWeek.setDate(lastWeek.getDate() - 6)


  const groups: ChatGroup[] = [
    {
      label: "Pinned",
      chats: [],
    },
    {
      label: "Today",
      chats: [],
    },
    {
      label: "Yesterday",
      chats: [],
    },
    {
      label: "Last 7 days",
      chats: [],
    },
    {
      label: "Older",
      chats: [],
    },
  ]


  for (const chat of sorted) {
    const updatedAt = getUpdatedTime(chat)

    if (chat.is_pinned) {
      groups[0]!.chats.push(chat)

    } else if (updatedAt >= today.getTime()) {
      groups[1]!.chats.push(chat)

    } else if (updatedAt >= yesterday.getTime()) {
      groups[2]!.chats.push(chat)

    } else if (updatedAt >= lastWeek.getTime()) {
      groups[3]!.chats.push(chat)

    } else {
      groups[4]!.chats.push(chat)
    }
  }


  // Avoid displaying empty sections.
  return groups.filter(
    (group) => group.chats.length > 0
  )
}