import { useState, type FormEvent } from "react"

import {
  ArrowUp,
  Sparkles,
  MessageSquare,
  ImagePlus,
  LoaderCircle,
  AlertCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"

import { cn } from "@/lib/utils"

import { getErrorMessage } from "@/shared/api/api-error"

import type {
  ChatMode,
  MessageCreate,
} from "@/shared/api/api-types"


const MAX_PROMPT_LENGTH = 4000


const RESOLUTIONS = [
  {
    value: "512x512",
    label: "512 × 512",
    width: 512,
    height: 512,
  },
  {
    value: "768x768",
    label: "768 × 768",
    width: 768,
    height: 768,
  },
  {
    value: "1024x1024",
    label: "1024 × 1024",
    width: 1024,
    height: 1024,
  },
  {
    value: "768x512",
    label: "768 × 512",
    width: 768,
    height: 512,
  },
  {
    value: "512x768",
    label: "512 × 768",
    width: 512,
    height: 768,
  },
  {
    value: "1024x768",
    label: "1024 × 768",
    width: 1024,
    height: 768,
  },
  {
    value: "768x1024",
    label: "768 × 1024",
    width: 768,
    height: 1024,
  },
] as const


const MODES = [
  {
    value: "AUTO",
    label: "Auto",
    icon: Sparkles,
  },
  {
    value: "CHAT",
    label: "Chat",
    icon: MessageSquare,
  },
  {
    value: "IMAGE",
    label: "Image",
    icon: ImagePlus,
  },
] as const

export interface PromptDraft {
  content: string

  width: number

  height: number

  prompt_enhancement: boolean
}


interface PromptComposerProps {
  initialMode: ChatMode

  initialDraft?: PromptDraft

  disabled?: boolean

  isSending?: boolean

  onSend: (
    data: MessageCreate
  ) => Promise<void>
}


export function PromptComposer({
  initialMode,
  initialDraft,
  disabled = false,
  isSending = false,
  onSend,
}: PromptComposerProps) {

const [prompt, setPrompt] = useState(
  initialDraft?.content ?? ""
)
  const [mode, setMode] =
    useState<ChatMode>(initialMode)

  const [resolution, setResolution] =
  useState(() => {

    if (!initialDraft) {
      return "512x512"
    }

    const value =
      `${initialDraft.width}x${initialDraft.height}`

    return RESOLUTIONS.some(
      (item) => item.value === value
    )
      ? value
      : "512x512"
  })

  const [enhancement, setEnhancement] =
  useState(
    initialDraft?.prompt_enhancement ?? true
  )

  const [error, setError] =
    useState<string | null>(null)


  const canSend =
    !disabled &&
    !isSending &&
    prompt.trim().length > 0 &&
    prompt.length <= MAX_PROMPT_LENGTH


  const showImageSettings = mode !== "CHAT"


  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (!canSend) return

    setError(null)

    const selectedResolution =
      RESOLUTIONS.find(
        (item) => item.value === resolution
      ) ?? RESOLUTIONS[0]


    const payload: MessageCreate = {
      content: prompt.trim(),

      mode,

      ...(showImageSettings
        ? {
            width: selectedResolution.width,

            height: selectedResolution.height,

            prompt_enhancement: enhancement,
          }
        : {}),
    }


    try {
      await onSend(payload)

      // Clear only after the backend accepts the message.
      setPrompt("")

    } catch (error) {
      setError(getErrorMessage(error))
    }
  }


  return (
    <form
      onSubmit={handleSubmit}
      className="w-full space-y-3"
    >

      {/* Submission error */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2
                     rounded-xl bg-destructive/10
                     p-3 text-sm text-destructive"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
          />

          <span>{error}</span>
        </div>
      )}


      {/* Composer container */}

      <div
  className="rounded-2xl border
             border-border bg-card p-2
             shadow-sm transition-colors
             focus-within:border-primary/50"
>

        {/* Prompt input */}

        <Textarea
          value={prompt}
          onChange={(event) => {
            setPrompt(event.target.value)

            if (error) setError(null)
          }}
          placeholder={
            mode === "IMAGE"
              ? "Describe the image you want to generate..."
              : mode === "CHAT"
                ? "Ask Qwen anything..."
                : "Describe what you want to create..."
          }
          aria-label="Message prompt"
          maxLength={MAX_PROMPT_LENGTH}
          disabled={disabled || isSending}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault()

              if (canSend) {
                event.currentTarget.form
                  ?.requestSubmit()
              }
            }
          }}
          className="min-h-[48px] max-h-32
           field-sizing-content
           resize-none overflow-y-auto
           border-0 bg-transparent
           px-2 py-2 text-sm
           shadow-none
           focus-visible:ring-0
           dark:bg-transparent"
        />


        {/* Composer toolbar */}

        <div
          className="flex flex-wrap items-center
                     justify-between gap-3 pt-2"
        >

          {/* Mode selector */}

          <div
            className="flex items-center gap-1
                       rounded-xl bg-muted p-1"
          >
            {MODES.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.value}
                  type="button"
                  disabled={disabled || isSending}
                  aria-pressed={mode === item.value}
                  onClick={() =>
                    setMode(item.value)
                  }
                  className={cn(
                    "flex items-center gap-1.5",
                    "rounded-lg px-2.5 py-2",
                    "text-xs font-medium",
                    "transition-colors",

                    mode === item.value
                      ? "bg-background text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-3.5" />

                  {item.label}

                </button>
              )
            })}
          </div>


          {/* Send button */}

          <div className="ml-auto flex items-center gap-3">

            <span
              className="hidden text-xs
                         text-muted-foreground
                         sm:inline"
            >
              {prompt.length}/{MAX_PROMPT_LENGTH}
            </span>

            <Button
              type="submit"
              disabled={!canSend}
              size="icon"
              title="Send message"
              aria-label="Send message"
              className="size-10 rounded-xl
                         transition-all
                         active:scale-95"
            >
              {isSending ? (
                <LoaderCircle
                  className="size-5 animate-spin"
                />
              ) : (
                <ArrowUp className="size-5" />
              )}
            </Button>

          </div>
        </div>


        {/* Image generation settings */}

        {showImageSettings && (
  <div
    className="mt-2 flex flex-wrap
               items-center gap-x-4 gap-y-2
               border-t border-border pt-2"
  >

            {/* Image resolution */}

            <div className="flex items-center gap-2">

              <ImagePlus
                className="size-4 text-muted-foreground"
              />

              <Select
                value={resolution}
                onValueChange={setResolution}
                disabled={disabled || isSending}
              >
                <SelectTrigger
                  aria-label="Image resolution"
                  className="h-8 min-w-[120px]
                             rounded-lg text-xs"
                >
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>

                  {RESOLUTIONS.map((item) => (
                    <SelectItem
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </SelectItem>
                  ))}

                </SelectContent>
              </Select>

            </div>


            {/* Prompt enhancement */}

            <div className="flex items-center gap-2">

              <Switch
                id="prompt-enhancement"
                checked={enhancement}
                onCheckedChange={setEnhancement}
                disabled={disabled || isSending}
              />

              <label
                htmlFor="prompt-enhancement"
                className="cursor-pointer
                           text-xs text-muted-foreground"
              >
                Enhance prompt
              </label>

            </div>

          </div>
        )}

      </div>


      {/* Keyboard instructions */}

      <p
        className="text-center text-xs
                   text-muted-foreground"
      >
        Enter to send · Shift + Enter for a new line
      </p>

    </form>
  )
}