import {
  Maximize2,
  Download,
  Trash2,
  LoaderCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import type {
  ImageResponse,
} from "@/shared/api/api-types"

import { ProtectedImage } from "./ProtectedImage"

import { formatImageDate } from "../utils/image-metadata"


interface GalleryImageCardProps {
  image: ImageResponse

  downloading?: boolean

  onPreview: (image: ImageResponse) => void

  onDownload: (image: ImageResponse) => void

  onDelete: (image: ImageResponse) => void
}


export function GalleryImageCard({
  image,
  downloading = false,
  onPreview,
  onDownload,
  onDelete,
}: GalleryImageCardProps) {

  return (
    <article
      className="overflow-hidden rounded-2xl
                 border border-border bg-card
                 transition-all duration-300
                 hover:border-primary/30
                 hover:shadow-lg"
    >

      {/* Image thumbnail */}

      {/* Image thumbnail */}

<ProtectedImage
  imageId={image.id}
  alt={image.original_prompt.slice(0, 160)}
  variant="thumbnail"
  onPreview={() => onPreview(image)}
/>

{/* Image metadata */}

<div className="space-y-3 px-4 pt-4">

  <p
    title={image.original_prompt}
    className="min-h-10 line-clamp-2
               text-sm font-medium
               leading-relaxed"
  >
    {image.original_prompt}
  </p>


  <div
    className="flex flex-wrap items-center
               justify-between gap-2 text-xs"
  >

    <span
      className="rounded-md bg-primary/10 px-2 py-1
                 font-medium text-primary"
    >
      {image.width} × {image.height}
    </span>

    <span className="text-muted-foreground">
      {image.generation_time.toFixed(1)}s
    </span>

  </div>


  <p className="text-xs text-muted-foreground">
    {formatImageDate(image.created_at)}
  </p>

</div>


      {/* Image actions */}

      <div
        className="flex items-center
                   justify-between px-3 py-2"
      >

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPreview(image)}
          className="gap-2 rounded-lg"
        >
          <Maximize2 className="size-3.5" />

          View
        </Button>


        <div className="flex items-center gap-1">

          <Button
            variant="ghost"
            size="icon"
            disabled={downloading}
            title="Download image"
            aria-label="Download image"
            onClick={() => onDownload(image)}
            className="size-9 rounded-lg"
          >
            {downloading ? (
              <LoaderCircle
                className="size-4 animate-spin"
              />
            ) : (
              <Download className="size-4" />
            )}
          </Button>


          <Button
            variant="ghost"
            size="icon"
            title="Delete image"
            aria-label="Delete image"
            disabled={downloading}
            onClick={() => onDelete(image)}
            className="size-9 rounded-lg
                       text-muted-foreground
                       hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>

        </div>

      </div>

    </article>
  )
}