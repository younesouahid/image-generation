import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { toast } from "sonner"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { getQueryKeys } from "@/shared/query/query-keys"

import { getErrorMessage } from "@/shared/api/api-error"

import { imageApi } from "../api/image-api"

import { downloadImageFile } from "../utils/download-image"


const PAGE_SIZE = 12


// =============================
// IMAGE GALLERY QUERY
// =============================

export function useImages() {

  const user = useAuthStore(
    (state) => state.user
  )

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)


  return useInfiniteQuery({

    queryKey: [
      ...keys.images.lists,
      "infinite",
      {
        limit: PAGE_SIZE,
      },
    ],

    initialPageParam: 0,

    queryFn: ({ pageParam }) =>
      imageApi.getImages({
        limit: PAGE_SIZE,
        offset: pageParam,
      }),

    getNextPageParam: (
      lastPage,
      allPages
    ) => {
      return lastPage.length < PAGE_SIZE
        ? undefined
        : allPages.length * PAGE_SIZE
    },

    enabled: Boolean(user),

    staleTime: 30_000,

  })
}


// =============================
// DOWNLOAD IMAGE
// =============================

export function useDownloadImage() {

  return useMutation({

    mutationFn: (imageId: string) =>
      downloadImageFile(imageId),

    onSuccess: () => {
      toast.success("Download started.")
    },

    onError: (error) => {
      toast.error(getErrorMessage(error))
    },

  })
}


// =============================
// DELETE IMAGE
// =============================

export function useDeleteImage() {

  const queryClient = useQueryClient()

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)


  return useMutation({

    mutationFn: (imageId: string) =>
      imageApi.deleteImage(imageId),

    onSuccess: async (_, imageId) => {

      if (
        useAuthStore.getState().sessionVersion !==
        sessionVersion
      ) {
        return
      }


      await Promise.all([

        queryClient.invalidateQueries({
          queryKey: keys.images.lists,
        }),

        queryClient.invalidateQueries({
          queryKey: keys.messages.all,
        }),

        queryClient.invalidateQueries({
          queryKey: keys.chats.lists,
        }),

      ])


      queryClient.removeQueries({
        queryKey: keys.images.detail(imageId),
      })

      toast.success("Image deleted successfully.")

    },

  })
}