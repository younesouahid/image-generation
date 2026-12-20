import { useState } from "react"

import { useNavigate } from "react-router-dom"

import {
  Download,
  Trash2,
  LoaderCircle,
  Copy,
  Sparkles,
  MessageSquare,
} from "lucide-react"

import { toast } from "sonner"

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

import type {
  PromptDraft,
} from "@/features/messages/components/PromptComposer"

import { messageApi } from "@/features/messages/api/message-api"

import { useCreateChat } from "@/features/chats/hooks/use-chats"

import { getErrorMessage } from "@/shared/api/api-error"

import { formatImageDate } from "../utils/image-metadata"

import { ProtectedImage } from "./ProtectedImage"


interface ImagePreviewDialogProps {
  image: ImageResponse

  downloading?: boolean

  onClose: () => void

  onDownload: (image: ImageResponse) => void

  onDelete: (image: ImageResponse) => void
}


interface MetadataItemProps {
  label: string

  value: string | number
}


function MetadataItem({
  label,
  value,
}: MetadataItemProps) {

  return (
    <div
      className="min-w-0 rounded-xl
                 bg-muted p-3"
    >
      <p className="text-xs text-muted-foreground">
        {label}
      </p>

      <p
        className="mt-1 break-words
                   text-sm font-medium"
      >
        {value}
      </p>
    </div>
  )
}


interface PromptSectionProps {
  title: string

  prompt: string
}


function PromptSection({
  title,
  prompt,
}: PromptSectionProps) {

  async function handleCopy() {

    try {

      await navigator.clipboard.writeText(prompt)

      toast.success("Prompt copied.")

    } catch {

      toast.error("Unable to copy prompt.")
    }
  }


  return (
    <div className="space-y-2">

      <div
        className="flex items-center
                   justify-between gap-2"
      >

        <h3 className="text-sm font-semibold">
          {title}
        </h3>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => void handleCopy()}
          className="rounded-lg"
        >
          <Copy className="size-3.5" />

          Copy
        </Button>

      </div>


      <div
        className="max-h-44 overflow-y-auto
                   whitespace-pre-wrap break-words
                   rounded-xl border border-border
                   bg-muted/50 p-3
                   text-sm leading-relaxed"
      >
        {prompt}
      </div>

    </div>
  )
}


export function ImagePreviewDialog({
  image,
  downloading = false,
  onClose,
  onDownload,
  onDelete,
}: ImagePreviewDialogProps) {

  const navigate = useNavigate()

  const createChat = useCreateChat()

  const [openingConversation, setOpeningConversation] =
    useState(false)


  const busy =
    downloading ||
    openingConversation ||
    createChat.isPending


  // =============================
  // OPEN ORIGINAL CONVERSATION
  // =============================

  async function handleOpenConversation() {

    setOpeningConversation(true)

    try {

      const message =
        await messageApi.getMessage(
          image.message_id
        )

      onClose()

      navigate(`/app/chat/${message.chat_id}`)

    } catch (error) {

      toast.error(getErrorMessage(error))

    } finally {

      setOpeningConversation(false)
    }
  }


  // =============================
  // REUSE IMAGE PROMPT
  // =============================

  async function handleReusePrompt() {

    try {

      const title =
        image.original_prompt
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 64) ||
        "New image creation"


      const chat =
        await createChat.mutateAsync({
          title,
          mode: "IMAGE",
        })


      const promptDraft: PromptDraft = {

        content: image.original_prompt,

        width: image.width,

        height: image.height,

        prompt_enhancement: Boolean(
          image.enhanced_prompt?.trim()
        ),
      }


      onClose()

      navigate(
        `/app/chat/${chat.id}`,
        {
          state: {
            promptDraft,
          },
        }
      )

    } catch (error) {

      toast.error(getErrorMessage(error))
    }
  }


  return (
    <Dialog
      open={true}
      onOpenChange={(open) => {

        if (!open && !busy) {

          onClose()
        }
      }}
    >

      <DialogContent
        className="max-h-[92dvh] overflow-y-auto
                   rounded-2xl sm:max-w-6xl"
      >

        <DialogHeader>

          <DialogTitle>
            Image details
          </DialogTitle>

          <DialogDescription>
            Preview and manage your generated image.
          </DialogDescription>

        </DialogHeader>


        {/* ============================= */}
        {/* Image and metadata */}
        {/* ============================= */}

        <div
          className="grid items-start gap-6
                     lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
        >

          {/* Image preview */}

          <ProtectedImage
            imageId={image.id}
            variant="preview"
            alt={image.original_prompt.slice(0, 160)}
          />


          {/* Details panel */}

          <div className="min-w-0 space-y-5">

            <h2 className="text-sm font-semibold">
              Generation information
            </h2>


            {/* Metadata grid */}

            <div className="grid grid-cols-2 gap-2">

              <MetadataItem
                label="Resolution"
                value={`${image.width} × ${image.height}`}
              />

              <MetadataItem
                label="Generation time"
                value={`${image.generation_time.toFixed(2)} s`}
              />

              <MetadataItem
                label="Steps"
                value={image.steps}
              />

              <MetadataItem
                label="CFG scale"
                value={image.cfg_scale}
              />

              <MetadataItem
                label="Seed"
                value={image.seed ?? "Unavailable"}
              />

              <MetadataItem
                label="Created"
                value={formatImageDate(image.created_at)}
              />

            </div>


            {/* Model information */}

            <MetadataItem
              label="AI model"
              value={image.model_name}
            />


            {/* Original prompt */}

            <PromptSection
              title="Original prompt"
              prompt={image.original_prompt}
            />


            {/* Enhanced prompt */}

            {image.enhanced_prompt && (
              <PromptSection
                title="Enhanced prompt"
                prompt={image.enhanced_prompt}
              />
            )}


            {/* Conversation and reuse actions */}

            <div className="space-y-2">

              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void handleOpenConversation()
                }
                className="w-full rounded-xl"
              >

                {openingConversation ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                  />
                ) : (
                  <MessageSquare className="size-4" />
                )}

                Open original conversation

              </Button>


              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void handleReusePrompt()
                }
                className="w-full rounded-xl"
              >

                {createChat.isPending ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                  />
                ) : (
                  <Sparkles className="size-4" />
                )}

                Use this prompt

              </Button>

            </div>

          </div>

        </div>


        {/* ============================= */}
        {/* Download and delete actions */}
        {/* ============================= */}

        <DialogFooter className="gap-2">

          <Button
            variant="outline"
            disabled={busy}
            onClick={() => onDelete(image)}
            className="rounded-xl text-destructive"
          >
            <Trash2 className="size-4" />

            Delete
          </Button>


          <Button
            disabled={busy}
            onClick={() => onDownload(image)}
            className="rounded-xl"
          >

            {downloading ? (
              <LoaderCircle
                className="size-4 animate-spin"
              />
            ) : (
              <Download className="size-4" />
            )}

            {downloading
              ? "Downloading..."
              : "Download image"}

          </Button>

        </DialogFooter>

      </DialogContent>

    </Dialog>
  )
}