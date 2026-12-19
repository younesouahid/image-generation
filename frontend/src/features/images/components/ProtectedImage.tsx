import { useEffect, useRef } from "react"

import { useQuery } from "@tanstack/react-query"

import {
  ImageOff,
  LoaderCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { getQueryKeys } from "@/shared/query/query-keys"

import { imageApi } from "../api/image-api"


interface ProtectedImageProps {
  imageId: string
  alt?: string
}


export function ProtectedImage({
  imageId,
  alt = "Generated image",
}: ProtectedImageProps) {

  const imageRef = useRef<HTMLImageElement>(null)

  const user = useAuthStore(
    (state) => state.user
  )

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)


  const image = useQuery({
    queryKey: [
      ...keys.images.detail(imageId),
      "content",
    ],

    queryFn: ({ signal }) =>
      imageApi.getImageContent(imageId, signal),

    enabled: Boolean(user && imageId),

    staleTime: 5 * 60 * 1000,

    gcTime: 30 * 1000,
  })


  // Create and release the temporary image URL.
  useEffect(() => {
    if (!image.data || !imageRef.current) {
      return
    }

    const element = imageRef.current

    const objectUrl = URL.createObjectURL(
      image.data
    )

    element.src = objectUrl

    return () => {
      element.removeAttribute("src")

      URL.revokeObjectURL(objectUrl)
    }

  }, [image.data])


  if (image.isLoading) {
    return (
      <div
        className="flex aspect-square w-full
                   max-w-sm items-center
                   justify-center rounded-2xl
                   border border-border bg-muted"
      >
        <LoaderCircle
          className="size-6 animate-spin
                     text-muted-foreground"
        />
      </div>
    )
  }


  if (image.isError || !image.data) {
    return (
      <div
        className="flex aspect-square w-full
                   max-w-sm flex-col items-center
                   justify-center gap-4 rounded-2xl
                   border border-border bg-muted"
      >
        <ImageOff
          className="size-8 text-muted-foreground"
        />

        <p className="text-sm text-muted-foreground">
          Unable to load image
        </p>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void image.refetch()}
        >
          Try again
        </Button>
      </div>
    )
  }


  return (
    <figure
      className="max-w-xl overflow-hidden
                 rounded-2xl border border-border"
    >
      <img
        ref={imageRef}
        alt={alt}
        className="block max-h-[640px] w-auto
                   max-w-full object-contain"
      />
    </figure>
  )
}