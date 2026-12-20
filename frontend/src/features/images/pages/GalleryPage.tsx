import { useState } from "react"

import { Link } from "react-router-dom"

import {
  Images,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ChevronDown,
  Sparkles,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import { cn } from "@/lib/utils"

import { getErrorMessage } from "@/shared/api/api-error"

import type {
  ImageResponse,
} from "@/shared/api/api-types"

import {
  useImages,
  useDownloadImage,
} from "../hooks/use-images"

import { GalleryImageCard } from "../components/GalleryImageCard"

import { ImagePreviewDialog } from "../components/ImagePreviewDialog"

import { DeleteImageDialog } from "../components/DeleteImageDialog"

import { GalleryToolbar } from "../components/GalleryToolbar"

import {
  getImageResolutions,
  filterAndSortImages,
  type GallerySort,
} from "../utils/image-metadata"


type GalleryAction = {
  type: "preview" | "delete"

  image: ImageResponse
}


export function GalleryPage() {

  const gallery = useImages()

  const download = useDownloadImage()

  const [action, setAction] =
    useState<GalleryAction | null>(null)

    const [search, setSearch] = useState("")

const [resolution, setResolution] =
  useState("ALL")

const [sort, setSort] =
  useState<GallerySort>("NEWEST")


  // Merge pages and remove duplicate IDs.
  const images = [
    ...new Map(

      (gallery.data?.pages.flat() ?? []).map(
        (image) =>
          [image.id, image] as const
      )

    ).values(),
  ]

  const resolutions = getImageResolutions(
  images,
  resolution
)

const filteredImages = filterAndSortImages(
  images,
  search,
  resolution,
  sort
)


function resetFilters() {
  setSearch("")

  setResolution("ALL")

  setSort("NEWEST")
}


  function handlePreview(
    image: ImageResponse
  ) {
    setAction({
      type: "preview",
      image,
    })
  }


  function handleDelete(
    image: ImageResponse
  ) {
    setAction({
      type: "delete",
      image,
    })
  }


  function handleDownload(
    image: ImageResponse
  ) {
    download.mutate(image.id)
  }


  return (
    <div
      className="mx-auto w-full max-w-7xl
                 px-4 py-6 sm:px-8 sm:py-8"
    >

      {/* ============================= */}
      {/* Gallery header */}
      {/* ============================= */}

      <div
        className="mb-8 flex flex-wrap
                   items-center justify-between gap-4"
      >

        <div className="flex items-center gap-4">

          <div
            className="flex size-12 shrink-0
                       items-center justify-center
                       rounded-2xl bg-primary/10"
          >
            <Images className="size-6 text-primary" />
          </div>


          <div>

            <h1
              className="text-2xl font-semibold
                         tracking-tight sm:text-3xl"
            >
              Image gallery
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              {filteredImages.length} of {images.length} loaded images
            </p>

          </div>

        </div>


        <Button
          variant="outline"
          disabled={gallery.isFetching}
          onClick={() => void gallery.refetch()}
          className="rounded-xl"
        >
          <RefreshCw
            className={cn(
              "size-4",

              gallery.isFetching &&
                "animate-spin"
            )}
          />

          Refresh
        </Button>

      </div>

      {/* Gallery filters */}

{images.length > 0 && (
  <GalleryToolbar
    search={search}
    resolution={resolution}
    sort={sort}
    resolutions={resolutions}
    onSearchChange={setSearch}
    onResolutionChange={setResolution}
    onSortChange={setSort}
    onReset={resetFilters}
  />
)}


      {/* ============================= */}
      {/* Loading state */}
      {/* ============================= */}

      {gallery.isLoading && (
        <div
          className="grid grid-cols-2 gap-4
                     md:grid-cols-3 xl:grid-cols-4"
        >

          {Array.from({
            length: 8,
          }).map((_, index) => (

            <div
              key={index}
              className="overflow-hidden rounded-2xl
                         border border-border bg-card"
            >

              <div
                className="aspect-square
                           animate-pulse bg-muted"
              />

              <div className="h-12" />

            </div>

          ))}

        </div>
      )}


      {/* ============================= */}
      {/* Error state */}
      {/* ============================= */}

      {gallery.isError && (
        <div
          className="mb-6 flex flex-col
                     items-center justify-center
                     gap-4 rounded-2xl
                     border border-destructive/20
                     bg-destructive/5 p-6
                     text-center"
        >

          <AlertCircle
            className="size-8 text-destructive"
          />

          <h2 className="font-medium">
            Unable to load images
          </h2>

          <p className="text-sm text-muted-foreground">
            {getErrorMessage(gallery.error)}
          </p>

          <Button
            variant="outline"
            onClick={() => void gallery.refetch()}
            className="rounded-xl"
          >
            Try again
          </Button>

        </div>
      )}


      {/* ============================= */}
      {/* Empty state */}
      {/* ============================= */}

      {!gallery.isLoading &&
        !gallery.isError &&
        images.length === 0 && (

          <div
            className="flex min-h-[420px]
                       flex-col items-center
                       justify-center gap-5
                       rounded-3xl
                       border border-dashed
                       border-border p-6 text-center"
          >

            <div
              className="flex size-20
                         items-center justify-center
                         rounded-3xl bg-primary/10"
            >
              <Images
                className="size-10 text-primary"
              />
            </div>

            <h2 className="text-xl font-semibold">
              Your gallery is empty
            </h2>

            <p
              className="max-w-sm text-sm
                         leading-relaxed
                         text-muted-foreground"
            >
              Generate an image in your creative
              workspace to start building your gallery.
            </p>


            <Button asChild className="rounded-xl">

              <Link to="/app">
                <Sparkles className="size-4" />

                Go to workspace
              </Link>

            </Button>

          </div>

        )}

        {images.length > 0 &&
  filteredImages.length === 0 && (

    <div
      className="flex flex-col items-center
                 justify-center gap-4
                 rounded-2xl border
                 border-dashed border-border
                 p-12 text-center"
    >

      <p className="font-medium">
        No matching images
      </p>

      <p className="text-sm text-muted-foreground">
        {gallery.hasNextPage
          ? "No matches in the loaded images. Try loading more."
          : "Try another search or resolution."}
      </p>

      <Button
        variant="outline"
        onClick={resetFilters}
      >
        Reset filters
      </Button>

    </div>

  )}


      {/* ============================= */}
      {/* Image gallery grid */}
      {/* ============================= */}

{filteredImages.length > 0 && (
        <div
          className="grid grid-cols-1 gap-5
                     min-[480px]:grid-cols-2
                     lg:grid-cols-3
                     xl:grid-cols-4"
        >

{filteredImages.map((image) => (
            <GalleryImageCard
              key={image.id}
              image={image}
              downloading={
                download.isPending &&
                download.variables === image.id
              }
              onPreview={handlePreview}
              onDownload={handleDownload}
              onDelete={handleDelete}
            />

          ))}

        </div>

      )}


      {/* ============================= */}
      {/* Pagination */}
      {/* ============================= */}

      {gallery.hasNextPage && (

        <div className="mt-8 flex justify-center">

          <Button
            variant="outline"
            disabled={gallery.isFetching}
            onClick={() =>
              void gallery.fetchNextPage()
            }
            className="rounded-xl"
          >

            {gallery.isFetchingNextPage ? (
              <LoaderCircle
                className="size-4 animate-spin"
              />
            ) : (
              <ChevronDown className="size-4" />
            )}

            {gallery.isFetchingNextPage
              ? "Loading images..."
              : "Load more images"}

          </Button>

        </div>

      )}


      {/* ============================= */}
      {/* Image preview dialog */}
      {/* ============================= */}

      {action?.type === "preview" && (
        <ImagePreviewDialog
          key={`preview-${action.image.id}`}
          image={action.image}
          downloading={
            download.isPending &&
            download.variables === action.image.id
          }
          onClose={() => setAction(null)}
          onDownload={handleDownload}
          onDelete={handleDelete}
        />
      )}


      {/* ============================= */}
      {/* Delete confirmation dialog */}
      {/* ============================= */}

      {action?.type === "delete" && (
        <DeleteImageDialog
          key={`delete-${action.image.id}`}
          image={action.image}
          onClose={() => setAction(null)}
        />
      )}

    </div>
  )
}