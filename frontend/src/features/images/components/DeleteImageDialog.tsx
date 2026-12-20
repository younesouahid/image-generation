import { useState } from "react"

import {
  Trash2,
  LoaderCircle,
  AlertCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"

import type {
  ImageResponse,
} from "@/shared/api/api-types"

import { getErrorMessage } from "@/shared/api/api-error"

import { useDeleteImage } from "../hooks/use-images"

import { ProtectedImage } from "./ProtectedImage"


interface DeleteImageDialogProps {
  image: ImageResponse

  onClose: () => void
}


export function DeleteImageDialog({
  image,
  onClose,
}: DeleteImageDialogProps) {

  const deleteImage = useDeleteImage()

  const [error, setError] =
    useState<string | null>(null)


  async function handleDelete() {

    if (deleteImage.isPending) return

    setError(null)

    try {

      await deleteImage.mutateAsync(image.id)

      onClose()

    } catch (error) {

      setError(getErrorMessage(error))
    }
  }


  return (
    <Dialog
      open={true}
      onOpenChange={(open) => {

        if (
          !open &&
          !deleteImage.isPending
        ) {
          onClose()
        }
      }}
    >

      <DialogContent
        className="rounded-2xl sm:max-w-md"
      >

        <DialogHeader>

          <div
            className="mb-2 flex size-12
                       items-center justify-center
                       rounded-xl bg-destructive/10"
          >
            <Trash2
              className="size-6 text-destructive"
            />
          </div>

          <DialogTitle>
            Delete image?
          </DialogTitle>

          <DialogDescription>
            This permanently removes the generated
            image from your gallery and conversation.
            This action cannot be undone.
          </DialogDescription>

        </DialogHeader>


        {/* Image to delete */}

        <div
          className="mx-auto w-40
                     overflow-hidden rounded-xl"
        >
          <ProtectedImage
            imageId={image.id}
            variant="thumbnail"
          />
        </div>


        {/* Error message */}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2
                       rounded-xl bg-destructive/10
                       p-3 text-sm text-destructive"
          >
            <AlertCircle className="size-4 shrink-0" />

            {error}
          </div>
        )}


        <DialogFooter className="gap-2">

          <Button
            variant="outline"
            disabled={deleteImage.isPending}
            onClick={onClose}
            className="rounded-xl"
          >
            Cancel
          </Button>


          <Button
            variant="destructive"
            disabled={deleteImage.isPending}
            onClick={() => void handleDelete()}
            className="rounded-xl"
          >
            {deleteImage.isPending && (
              <LoaderCircle
                className="size-4 animate-spin"
              />
            )}

            {deleteImage.isPending
              ? "Deleting..."
              : "Delete permanently"}
          </Button>

        </DialogFooter>

      </DialogContent>

    </Dialog>
  )
}