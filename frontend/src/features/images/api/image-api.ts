import {
  authenticatedRequest,
  authenticatedBlob,
} from "@/shared/api/authenticated-client"

import {
  withQueryParams,
} from "@/shared/api/query-params"

import type {
  ImageResponse,
} from "@/shared/api/api-types"


export interface ImageListParams {

  limit?: number

  offset?: number
}


export const imageApi = {

  getImages(
    params: ImageListParams = {}
  ): Promise<ImageResponse[]> {

    const path = withQueryParams(
      "/images",
      {
        limit: params.limit ?? 50,
        offset: params.offset ?? 0,
      }
    )

    return authenticatedRequest<ImageResponse[]>(
      path
    )
  },


  getImage(
    imageId: string
  ): Promise<ImageResponse> {

    return authenticatedRequest<ImageResponse>(
      `/images/${encodeURIComponent(imageId)}`
    )
  },


  getImageContent(
    imageId: string,
    signal?: AbortSignal
  ): Promise<Blob> {

    return authenticatedBlob(
      `/images/${encodeURIComponent(imageId)}/content`,
      {
        signal,
        headers: {
          Accept: "image/png",
        },
      }
    )
  },


  downloadImage(
    imageId: string
  ): Promise<Blob> {

    return authenticatedBlob(
      `/images/${encodeURIComponent(imageId)}/download`,
      {
        headers: {
          Accept: "image/png",
        },
      }
    )
  },


  deleteImage(
    imageId: string
  ): Promise<void> {

    return authenticatedRequest<void>(
      `/images/${encodeURIComponent(imageId)}`,
      {
        method: "DELETE",
      }
    )
  },

}