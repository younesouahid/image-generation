import { useEffect, useRef } from "react"

import { useQuery } from "@tanstack/react-query"

import {
  ImageOff,
  LoaderCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import { cn } from "@/lib/utils"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { getQueryKeys } from "@/shared/query/query-keys"

import { imageApi } from "../api/image-api"


type ImageVariant =
  | "message"
  | "thumbnail"
  | "preview"


interface ProtectedImageProps {
  imageId: string

  alt?: string

  variant?: ImageVariant

  onPreview?: () => void
}


export function ProtectedImage({
  imageId,
  alt = "Generated image",
  variant = "message",
  onPreview,
}: ProtectedImageProps) {

  const imageRef =
    useRef<HTMLImageElement>(null)

  const clickable = Boolean(onPreview)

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
      imageApi.getImageContent(
        imageId,
        signal
      ),

    enabled: Boolean(user && imageId),

    staleTime: 5 * 60 * 1000,

    gcTime: 30 * 1000,

  })


  // Create and dispose of temporary object URLs.
  useEffect(() => {

    if (
      !image.data ||
      !imageRef.current
    ) {
      return
    }

    const element = imageRef.current

    const objectUrl =
      URL.createObjectURL(image.data)

    element.src = objectUrl

    return () => {

      element.removeAttribute("src")

      URL.revokeObjectURL(objectUrl)
    }

  }, [
    image.data,
    imageId,
    variant,
    clickable,
  ])


  const placeholderClass = cn(

    "flex flex-col items-center justify-center",
    "gap-3 overflow-hidden bg-muted",

    variant === "thumbnail"
      ? "aspect-square w-full"
      : "aspect-square w-full max-w-sm rounded-2xl border border-border"
  )


  // =============================
  // LOADING
  // =============================

  if (!image.data && image.isLoading) {
    return (
      <div className={placeholderClass}>

        <LoaderCircle
          className="size-6 animate-spin
                     text-muted-foreground"
        />

      </div>
    )
  }


  // =============================
  // ERROR
  // =============================

  if (!image.data) {
    return (
      <div className={placeholderClass}>

        <ImageOff
          className="size-8 text-muted-foreground"
        />

        <p className="text-xs text-muted-foreground">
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


  // =============================
  // IMAGE CONTENT
  // =============================

  const renderedImage = (
    <img
      ref={imageRef}
      alt={alt}
      className={cn(

        "block max-w-full",

        variant === "thumbnail"
          ? "h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"

          : variant === "preview"
            ? "mx-auto max-h-[65dvh] w-auto object-contain"

            : "max-h-[640px] w-auto object-contain"
      )}
    />
  )


  return (
    <figure
      className={cn(

        "overflow-hidden",

        variant === "thumbnail"
          ? "aspect-square w-full bg-muted"

          : variant === "preview"
            ? "flex w-full items-center justify-center rounded-xl bg-muted"

            : "max-w-xl rounded-2xl border border-border"
      )}
    >

      {onPreview ? (

        <button
          type="button"
          onClick={onPreview}
          aria-label="Open image preview"
          className="group block h-full w-full
                     overflow-hidden cursor-zoom-in
                     focus-visible:outline-2"
        >
          {renderedImage}
        </button>

      ) : (

        renderedImage

      )}

    </figure>
  )
}