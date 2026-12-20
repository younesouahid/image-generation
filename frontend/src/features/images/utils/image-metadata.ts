import type {
  ImageResponse,
} from "@/shared/api/api-types"


export type GallerySort =
  | "NEWEST"
  | "OLDEST"
  | "FASTEST"
  | "LARGEST"


export function formatImageDate(
  value: string,
  includeTime = false
): string {

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "Unknown date"
  }

  return includeTime

    ? date.toLocaleString()

    : date.toLocaleDateString(
        undefined,
        {
          day: "numeric",
          month: "short",
          year: "numeric",
        }
      )
}


export function getImageResolution(
  image: ImageResponse
): string {

  return `${image.width}x${image.height}`
}


export function getImageResolutions(
  images: ImageResponse[],
  selected = "ALL"
): string[] {

  const resolutions = new Set(
    images.map(getImageResolution)
  )

  if (selected !== "ALL") {
    resolutions.add(selected)
  }

  return [...resolutions].sort()
}


export function filterAndSortImages(
  images: ImageResponse[],
  search: string,
  resolution: string,
  sort: GallerySort
): ImageResponse[] {

  const normalizedSearch =
    search.trim().toLowerCase()


  const filtered = images.filter((image) => {

    const matchesSearch = [

      image.original_prompt,

      image.enhanced_prompt ?? "",

      image.model_name,

    ].some((value) =>
      value.toLowerCase().includes(
        normalizedSearch
      )
    )


    const matchesResolution =
      resolution === "ALL" ||
      getImageResolution(image) === resolution


    return (
      matchesSearch &&
      matchesResolution
    )
  })


  return filtered.sort((a, b) => {

    switch (sort) {

      case "OLDEST":
        return (
          Date.parse(a.created_at) -
          Date.parse(b.created_at)
        )

      case "FASTEST":
        return (
          a.generation_time -
          b.generation_time
        )

      case "LARGEST":
        return (
          b.width * b.height -
          a.width * a.height
        )

      case "NEWEST":
      default:
        return (
          Date.parse(b.created_at) -
          Date.parse(a.created_at)
        )
    }
  })
}