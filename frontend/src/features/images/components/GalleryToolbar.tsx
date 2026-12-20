import {
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react"

import { Input } from "@/components/ui/input"

import { Button } from "@/components/ui/button"

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"

import type {
  GallerySort,
} from "../utils/image-metadata"


interface GalleryToolbarProps {
  search: string

  resolution: string

  sort: GallerySort

  resolutions: string[]

  onSearchChange: (value: string) => void

  onResolutionChange: (value: string) => void

  onSortChange: (value: GallerySort) => void

  onReset: () => void
}


export function GalleryToolbar({
  search,
  resolution,
  sort,
  resolutions,
  onSearchChange,
  onResolutionChange,
  onSortChange,
  onReset,
}: GalleryToolbarProps) {

  const hasFilters =
    Boolean(search.trim()) ||
    resolution !== "ALL" ||
    sort !== "NEWEST"


  return (
    <div
      className="mb-6 flex flex-wrap
                 items-center gap-3"
    >

      {/* Search */}

      <div
        className="relative min-w-[200px] flex-1"
      >
        <Search
          className="pointer-events-none
                     absolute left-3 top-1/2
                     size-4 -translate-y-1/2
                     text-muted-foreground"
        />

        <Input
          value={search}
          onChange={(event) =>
            onSearchChange(event.target.value)
          }
          placeholder="Search image prompts..."
          aria-label="Search generated images"
          className="h-10 rounded-xl pl-10"
        />
      </div>


      {/* Resolution filter */}

      <Select
        value={resolution}
        onValueChange={onResolutionChange}
      >
        <SelectTrigger
          aria-label="Filter by resolution"
          className="h-10 w-full rounded-xl
                     sm:w-[160px]"
        >
          <SelectValue />
        </SelectTrigger>

        <SelectContent>

          <SelectItem value="ALL">
            All resolutions
          </SelectItem>

          {resolutions.map((value) => (
            <SelectItem
              key={value}
              value={value}
            >
              {value.replace("x", " × ")}
            </SelectItem>
          ))}

        </SelectContent>
      </Select>


      {/* Sorting */}

      <Select
        value={sort}
        onValueChange={(value) =>
          onSortChange(value as GallerySort)
        }
      >
        <SelectTrigger
          aria-label="Sort images"
          className="h-10 w-full rounded-xl
                     sm:w-[145px]"
        >
          <SlidersHorizontal className="size-4" />

          <SelectValue />
        </SelectTrigger>

        <SelectContent>

          <SelectItem value="NEWEST">
            Newest
          </SelectItem>

          <SelectItem value="OLDEST">
            Oldest
          </SelectItem>

          <SelectItem value="FASTEST">
            Fastest generation
          </SelectItem>

          <SelectItem value="LARGEST">
            Largest image
          </SelectItem>

        </SelectContent>
      </Select>


      {/* Reset filters */}

      {hasFilters && (
        <Button
          variant="ghost"
          onClick={onReset}
          className="rounded-xl"
        >
          <X className="size-4" />

          Reset
        </Button>
      )}

    </div>
  )
}