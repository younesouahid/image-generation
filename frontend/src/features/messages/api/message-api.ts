import {
  authenticatedRequest,
} from "@/shared/api/authenticated-client"

import {
  withQueryParams,
} from "@/shared/api/query-params"

import type {
  MessageCreate,
  MessageResponse,
  MessageAcceptedResponse,
} from "@/shared/api/api-types"


export interface MessageListParams {

  limit?: number

  offset?: number
}


export const messageApi = {

  getMessages(
    chatId: string,
    params: MessageListParams = {}
  ): Promise<MessageResponse[]> {

    const path = withQueryParams(
      `/chats/${encodeURIComponent(chatId)}/messages`,
      {
        limit: params.limit ?? 50,
        offset: params.offset ?? 0,
      }
    )

    return authenticatedRequest<MessageResponse[]>(
      path
    )
  },


  getMessage(
    messageId: string
  ): Promise<MessageResponse> {

    return authenticatedRequest<MessageResponse>(
      `/messages/${encodeURIComponent(messageId)}`
    )
  },


  createMessage(
    chatId: string,
    data: MessageCreate
  ): Promise<MessageAcceptedResponse> {

    return authenticatedRequest<MessageAcceptedResponse>(
      `/chats/${encodeURIComponent(chatId)}/messages`,
      {
        method: "POST",
        json: data,
      }
    )
  },

}