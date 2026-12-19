import { useState, type FormEvent } from "react"

import {
  Pencil,
  Trash2,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react"

import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"

import type { ChatResponse } from "@/shared/api/api-types"

import { getErrorMessage } from "@/shared/api/api-error"

import {
  useUpdateChat,
  useDeleteChat,
} from "../hooks/use-chats"


export type ChatAction = {
  type: "rename" | "delete"
  chat: ChatResponse
}


interface ChatActionDialogProps {
  action: ChatAction
  onClose: () => void
  onDeleted: (chatId: string) => void
}


export function ChatActionDialog({
  action,
  onClose,
  onDeleted,
}: ChatActionDialogProps) {
  const [title, setTitle] = useState(
    action.chat.title ?? ""
  )

  const [error, setError] =
    useState<string | null>(null)

  const updateChat = useUpdateChat()

  const deleteChat = useDeleteChat()

  const isRename = action.type === "rename"

  const loading =
    updateChat.isPending || deleteChat.isPending


  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (loading) return

    setError(null)

    try {
      if (isRename) {
        const normalizedTitle = title.trim()

        if (!normalizedTitle) {
          setError("Conversation title cannot be empty.")
          return
        }

        if (normalizedTitle.length > 255) {
          setError(
            "Conversation title cannot exceed 255 characters."
          )

          return
        }

        await updateChat.mutateAsync({
          chatId: action.chat.id,

          data: {
            title: normalizedTitle,
          },
        })

        toast.success("Conversation renamed.")

      } else {
        await deleteChat.mutateAsync(
          action.chat.id
        )

        toast.success("Conversation deleted.")

        onDeleted(action.chat.id)
      }

      onClose()

    } catch (error) {
      setError(getErrorMessage(error))
    }
  }


  return (
    <Dialog
      open={true}
      onOpenChange={(open) => {
        if (!open && !loading) {
          onClose()
        }
      }}
    >
      <DialogContent className="rounded-2xl sm:max-w-md">

        <DialogHeader>

          <div
            className={`mb-2 flex size-12
                        items-center justify-center
                        rounded-xl
                        ${
                          isRename
                            ? "bg-primary/10 text-primary"
                            : "bg-destructive/10 text-destructive"
                        }`}
          >
            {isRename ? (
              <Pencil className="size-5" />
            ) : (
              <Trash2 className="size-5" />
            )}
          </div>

          <DialogTitle>
            {isRename
              ? "Rename conversation"
              : "Delete conversation?"}
          </DialogTitle>

          <DialogDescription>
            {isRename
              ? "Choose a new name for your conversation."
              : "This action permanently deletes the conversation and its associated content. It cannot be undone."}
          </DialogDescription>

        </DialogHeader>


        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

          {isRename ? (
            <div className="space-y-2">
              <label
                htmlFor="conversation-title"
                className="text-sm font-medium"
              >
                Conversation title
              </label>

              <Input
                id="conversation-title"
                value={title}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                placeholder="Enter conversation title"
                disabled={loading}
                autoFocus
                required
                className="h-11 rounded-xl"
              />
            </div>

          ) : (
            <div
              className="flex items-start gap-3
                         rounded-xl bg-muted p-4"
            >
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0
                           text-destructive"
              />

              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  Conversation to delete
                </p>

                <p className="mt-1 break-words text-sm font-medium">
                  {action.chat.title || "Untitled conversation"}
                </p>
              </div>
            </div>
          )}


          {error && (
            <div
              role="alert"
              className="rounded-lg
                         bg-destructive/10 p-3
                         text-sm text-destructive"
            >
              {error}
            </div>
          )}


          <DialogFooter className="gap-2">

            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={onClose}
              className="rounded-xl"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant={
                isRename ? "default" : "destructive"
              }
              disabled={
                loading ||
                (isRename && !title.trim())
              }
              className="rounded-xl"
            >
              {loading && (
                <LoaderCircle
                  className="size-4 animate-spin"
                />
              )}

              {loading
                ? "Please wait..."
                : isRename
                  ? "Save changes"
                  : "Delete conversation"}
            </Button>

          </DialogFooter>

        </form>

      </DialogContent>
    </Dialog>
  )
}