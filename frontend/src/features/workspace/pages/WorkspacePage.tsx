import { useNavigate } from "react-router-dom"

import {
  Sparkles,
  MessageSquare,
  ImagePlus,
  ArrowUpRight,
  LoaderCircle,
} from "lucide-react"

import { motion } from "motion/react"
import { toast } from "sonner"

import { useAuthStore } from "@/features/auth/store/auth-store"

import { useCreateChat } from "@/features/chats/hooks/use-chats"

import { getErrorMessage } from "@/shared/api/api-error"

import type { ChatMode } from "@/shared/api/api-types"


export function WorkspacePage() {
  const navigate = useNavigate()

  const user = useAuthStore(
    (state) => state.user
  )

  const createChat = useCreateChat()


  async function startConversation(mode: ChatMode) {
    try {
      const chat = await createChat.mutateAsync({
        title:
          mode === "IMAGE"
            ? "New image creation"
            : "New conversation",

        mode,
      })

      navigate(`/app/chat/${chat.id}`)

    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }


  return (
    <div
      className="flex min-h-full items-center
                 justify-center px-6 py-12"
    >
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-3xl"
      >

        {/* Welcome section */}
        <div className="mb-12 text-center">
          <div
            className="mx-auto mb-6 flex size-20
                       items-center justify-center
                       rounded-3xl border
                       border-primary/15 bg-primary/10"
          >
            <Sparkles className="size-10 text-primary" />
          </div>

          <p
            className="mb-3 text-sm font-medium
                       text-primary"
          >
            Welcome, {user?.username ?? "Creator"}
          </p>

          <h1
            className="text-3xl font-semibold
                       tracking-tight sm:text-5xl"
          >
            What will you create today?
          </h1>

          <p
            className="mx-auto mt-4 max-w-lg
                       leading-relaxed
                       text-muted-foreground"
          >
            Brainstorm new ideas, explore your
            imagination and generate unique images
            with your local AI assistant.
          </p>
        </div>


        {/* Workspace actions */}
        <div className="grid gap-4 sm:grid-cols-2">

          {/* Chat mode */}
          <button
            type="button"
            disabled={createChat.isPending}
            onClick={() => startConversation("CHAT")}
            className="group relative rounded-2xl
                       border border-border bg-card
                       p-6 text-left transition-all
                       hover:border-primary/40
                       hover:shadow-lg
                       motion-safe:hover:-translate-y-1
                       focus-visible:outline-2
                       disabled:opacity-60"
          >
            <div
              className="mb-6 flex size-12
                         items-center justify-center
                         rounded-xl bg-primary/10"
            >
              <MessageSquare
                className="size-6 text-primary"
              />
            </div>

            <h2 className="text-lg font-semibold">
              Start a conversation
            </h2>

            <p
              className="mt-2 text-sm
                         leading-relaxed
                         text-muted-foreground"
            >
              Ask questions, explore ideas, write
              content and get creative assistance.
            </p>

            <div className="mt-6 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Qwen 2.5
              </span>

              {createChat.isPending &&
              createChat.variables?.mode === "CHAT" ? (
                <LoaderCircle
                  className="size-4 animate-spin
                             text-primary"
                />
              ) : (
                <ArrowUpRight
                  className="size-4 text-primary
                             transition-transform
                             group-hover:translate-x-1
                             group-hover:-translate-y-1"
                />
              )}
            </div>
          </button>


          {/* Image mode */}
          <button
            type="button"
            disabled={createChat.isPending}
            onClick={() => startConversation("IMAGE")}
            className="group relative rounded-2xl
                       border border-border bg-card
                       p-6 text-left transition-all
                       hover:border-primary/40
                       hover:shadow-lg
                       motion-safe:hover:-translate-y-1
                       focus-visible:outline-2
                       disabled:opacity-60"
          >
            <div
              className="mb-6 flex size-12
                         items-center justify-center
                         rounded-xl bg-primary/10"
            >
              <ImagePlus
                className="size-6 text-primary"
              />
            </div>

            <h2 className="text-lg font-semibold">
              Generate an image
            </h2>

            <p
              className="mt-2 text-sm
                         leading-relaxed
                         text-muted-foreground"
            >
              Transform your descriptions into
              illustrations, photographs and
              creative visual concepts.
            </p>

            <div className="mt-6 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Qwen Image 2.1
              </span>

              {createChat.isPending &&
              createChat.variables?.mode === "IMAGE" ? (
                <LoaderCircle
                  className="size-4 animate-spin
                             text-primary"
                />
              ) : (
                <ArrowUpRight
                  className="size-4 text-primary
                             transition-transform
                             group-hover:translate-x-1
                             group-hover:-translate-y-1"
                />
              )}
            </div>
          </button>
        </div>


        {/* Automatic mode */}
        <div className="mt-6 text-center">
          <button
            type="button"
            disabled={createChat.isPending}
            onClick={() => startConversation("AUTO")}
            className="inline-flex items-center
                       gap-2 rounded-xl px-4 py-2.5
                       text-sm font-medium
                       text-muted-foreground
                       transition-colors
                       hover:bg-muted
                       hover:text-primary
                       disabled:opacity-60"
          >
            {createChat.isPending &&
            createChat.variables?.mode === "AUTO" ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}

            Let the AI choose automatically
          </button>
        </div>

      </motion.div>
    </div>
  )
}