import {
  authenticatedRequest,
} from "@/shared/api/authenticated-client"

import {
  withQueryParams,
} from "@/shared/api/query-params"

import type {
  ChatCreate,
  ChatUpdate,
  ChatResponse,
} from "@/shared/api/api-types"


export interface ChatListParams {

  archived?: boolean

  limit?: number

  offset?: number
}


export const chatApi = {

  getChats(
    params: ChatListParams = {}
  ): Promise<ChatResponse[]> {

    const path = withQueryParams(
      "/chats",
      {
        archived: params.archived ?? false,
        limit: params.limit ?? 50,
        offset: params.offset ?? 0,
      }
    )

    return authenticatedRequest<ChatResponse[]>(
      path
    )
  },


  getChat(
    chatId: string
  ): Promise<ChatResponse> {

    return authenticatedRequest<ChatResponse>(
      `/chats/${encodeURIComponent(chatId)}`
    )
  },


  createChat(
    data: ChatCreate
  ): Promise<ChatResponse> {

    return authenticatedRequest<ChatResponse>(
      "/chats",
      {
        method: "POST",
        json: data,
      }
    )
  },


  updateChat(
    chatId: string,
    data: ChatUpdate
  ): Promise<ChatResponse> {

    return authenticatedRequest<ChatResponse>(
      `/chats/${encodeURIComponent(chatId)}`,
      {
        method: "PATCH",
        json: data,
      }
    )
  },


  deleteChat(
    chatId: string
  ): Promise<void> {

    return authenticatedRequest<void>(
      `/chats/${encodeURIComponent(chatId)}`,
      {
        method: "DELETE",
      }
    )
  },

}