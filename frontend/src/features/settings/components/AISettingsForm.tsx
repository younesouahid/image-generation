import { useState } from "react"
import type { FormEvent, ReactNode } from "react"

import {
  MessageSquare,
  ImageIcon,
  Save,
  Loader2,
  RotateCcw,
} from "lucide-react"

import { toast } from "sonner"

import { Button } from "@/components/ui/button"

import type {
  ChatMode,
  SettingsResponse,
  SettingsUpdate,
} from "@/shared/api/api-types"

import { getErrorMessage } from "@/shared/api/api-error"

import {
  useUpdateSettings,
} from "../hooks/use-settings"

type Dimension = 512 | 768 | 1024

interface AISettingsFormProps {
  settings: SettingsResponse
}

interface SettingsDraft {
  default_chat_mode: ChatMode
  default_width: Dimension
  default_height: Dimension
  prompt_enhancement: boolean
  streaming_enabled: boolean
  max_new_tokens: string
}

const DIMENSIONS = [512, 768, 1024] as const

const inputClassName =
  "h-10 w-full rounded-lg border border-border " +
  "bg-background px-3 text-sm outline-none " +
  "transition-colors focus:border-primary " +
  "sm:w-36"

function normalizeDimension(value: number): Dimension {
  if (value === 512 || value === 768 || value === 1024) {
    return value
  }

  return 512
}

function createDraft(
  settings: SettingsResponse
): SettingsDraft {
  return {
    default_chat_mode: settings.default_chat_mode,

    default_width: normalizeDimension(
      settings.default_width
    ),

    default_height: normalizeDimension(
      settings.default_height
    ),

    prompt_enhancement: settings.prompt_enhancement,

    streaming_enabled: settings.streaming_enabled,

    max_new_tokens: String(settings.max_new_tokens),
  }
}

interface SettingRowProps {
  title: string
  description: string
  children: ReactNode
}

function SettingRow({
  title,
  description,
  children,
}: SettingRowProps) {
  return (
    <label className="
      flex flex-col gap-3 py-4
      sm:flex-row sm:items-center
      sm:justify-between sm:gap-8
    ">
      <span className="min-w-0 space-y-1">
        <span className="block text-sm font-medium">
          {title}
        </span>

        <span className="
          block text-xs leading-relaxed
          text-muted-foreground
        ">
          {description}
        </span>
      </span>

      <span className="shrink-0">
        {children}
      </span>
    </label>
  )
}

interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
}

function SettingsToggle({
  checked,
  onChange,
}: ToggleProps) {
  return (
    <span className="relative inline-flex items-center">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) =>
          onChange(event.target.checked)
        }
        className="peer sr-only"
      />

      <span className="
        h-6 w-11 rounded-full
        bg-muted-foreground/30
        transition-colors
        peer-checked:bg-primary
        peer-focus-visible:ring-2
        peer-focus-visible:ring-ring
        peer-focus-visible:ring-offset-2
        peer-disabled:opacity-50
      "/>

      <span className="
        pointer-events-none absolute left-1
        size-4 rounded-full bg-white shadow-sm
        transition-transform
        peer-checked:translate-x-5
      "/>
    </span>
  )
}

export function AISettingsForm({
  settings,
}: AISettingsFormProps) {
  const [draft, setDraft] = useState<SettingsDraft>(
    () => createDraft(settings)
  )

  const updateSettings = useUpdateSettings()


  const originalDraft = createDraft(settings)

  const hasChanges =
    JSON.stringify(draft) !==
    JSON.stringify(originalDraft)

  const maxTokens = Number(draft.max_new_tokens)

  const validTokens =
    Number.isInteger(maxTokens) &&
    maxTokens >= 32 &&
    maxTokens <= 1024

  function updateField<K extends keyof SettingsDraft>(
    field: K,
    value: SettingsDraft[K]
  ) {
    setDraft((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (
      !hasChanges ||
      !validTokens ||
      updateSettings.isPending
    ) {
      return
    }

    const payload: SettingsUpdate = {
      default_chat_mode: draft.default_chat_mode,
      default_width: draft.default_width,
      default_height: draft.default_height,
      prompt_enhancement: draft.prompt_enhancement,
      streaming_enabled: draft.streaming_enabled,
      max_new_tokens: maxTokens,
    }

    try {
      const updatedSettings =
        await updateSettings.mutateAsync(payload)

      setDraft(createDraft(updatedSettings))

      toast.success("Settings saved successfully")
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  function handleReset() {
    setDraft(createDraft(settings))
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset
        disabled={updateSettings.isPending}
        className="min-w-0 space-y-6"
      >
        {/* Conversation settings */}

        <section className="
          rounded-2xl border border-border
          bg-card p-5 shadow-sm sm:p-6
        ">
          <div className="mb-4 flex items-center gap-3">
            <div className="
              rounded-xl bg-primary/10 p-3
              text-primary
            ">
              <MessageSquare className="size-5" />
            </div>

            <div>
              <h2 className="font-semibold">
                Conversation
              </h2>

              <p className="text-sm text-muted-foreground">
                Configure your conversational assistant.
              </p>
            </div>
          </div>

          <div className="divide-y divide-border">
            <SettingRow
              title="Default mode"
              description="Preferred mode for new conversations."
            >
              <select
                value={draft.default_chat_mode}
                onChange={(event) =>
                  updateField(
                    "default_chat_mode",
                    event.target.value as ChatMode
                  )
                }
                className={inputClassName}
              >
                <option value="AUTO">Auto</option>
                <option value="CHAT">Chat</option>
                <option value="IMAGE">Image</option>
              </select>
            </SettingRow>

            <SettingRow
              title="Text streaming"
              description="Display responses progressively."
            >
              <SettingsToggle
                checked={draft.streaming_enabled}
                onChange={(checked) =>
                  updateField(
                    "streaming_enabled",
                    checked
                  )
                }
              />
            </SettingRow>

            <SettingRow
              title="Maximum new tokens"
              description="Maximum response length, from 32 to 1024 tokens."
            >
              <input
                type="number"
                min={32}
                max={1024}
                step={1}
                required
                value={draft.max_new_tokens}
                onChange={(event) =>
                  updateField(
                    "max_new_tokens",
                    event.target.value
                  )
                }
                className={inputClassName}
              />
            </SettingRow>
          </div>
        </section>

        {/* Image generation settings */}

        <section className="
          rounded-2xl border border-border
          bg-card p-5 shadow-sm sm:p-6
        ">
          <div className="mb-4 flex items-center gap-3">
            <div className="
              rounded-xl bg-primary/10 p-3
              text-primary
            ">
              <ImageIcon className="size-5" />
            </div>

            <div>
              <h2 className="font-semibold">
                Image generation
              </h2>

              <p className="text-sm text-muted-foreground">
                Configure your default image preferences.
              </p>
            </div>
          </div>

          <div className="divide-y divide-border">
            <SettingRow
              title="Default width"
              description="Generated image width in pixels."
            >
              <select
                value={draft.default_width}
                onChange={(event) =>
                  updateField(
                    "default_width",
                    normalizeDimension(
                      Number(event.target.value)
                    )
                  )
                }
                className={inputClassName}
              >
                {DIMENSIONS.map((dimension) => (
                  <option
                    key={dimension}
                    value={dimension}
                  >
                    {dimension} px
                  </option>
                ))}
              </select>
            </SettingRow>

            <SettingRow
              title="Default height"
              description="Generated image height in pixels."
            >
              <select
                value={draft.default_height}
                onChange={(event) =>
                  updateField(
                    "default_height",
                    normalizeDimension(
                      Number(event.target.value)
                    )
                  )
                }
                className={inputClassName}
              >
                {DIMENSIONS.map((dimension) => (
                  <option
                    key={dimension}
                    value={dimension}
                  >
                    {dimension} px
                  </option>
                ))}
              </select>
            </SettingRow>

            <SettingRow
              title="Prompt enhancement"
              description="Use Qwen Chat to improve image prompts before generation."
            >
              <SettingsToggle
                checked={draft.prompt_enhancement}
                onChange={(checked) =>
                  updateField(
                    "prompt_enhancement",
                    checked
                  )
                }
              />
            </SettingRow>
          </div>

          {/* Fixed model parameters */}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-muted/50 p-4">
              <p className="text-xs text-muted-foreground">
                Sampling steps
              </p>

              <p className="mt-1 text-xl font-semibold">
                {settings.default_steps}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Fixed by model
              </p>
            </div>

            <div className="rounded-xl bg-muted/50 p-4">
              <p className="text-xs text-muted-foreground">
                CFG scale
              </p>

              <p className="mt-1 text-xl font-semibold">
                {settings.default_cfg_scale.toFixed(1)}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Fixed by model
              </p>
            </div>
          </div>
        </section>
      </fieldset>

      {/* Form actions */}

      <div className="
        mt-6 flex flex-wrap items-center
        justify-end gap-3
      ">
        {hasChanges && (
          <p className="
            mr-auto text-xs text-muted-foreground
          ">
            You have unsaved changes.
          </p>
        )}

        <Button
          type="button"
          variant="outline"
          disabled={
            !hasChanges || updateSettings.isPending
          }
          onClick={handleReset}
        >
          <RotateCcw className="mr-2 size-4" />
          Reset changes
        </Button>

        <Button
          type="submit"
          disabled={
            !hasChanges ||
            !validTokens ||
            updateSettings.isPending
          }
        >
          {updateSettings.isPending ? (
            <Loader2 className="
              mr-2 size-4 animate-spin
            "/>
          ) : (
            <Save className="mr-2 size-4" />
          )}

          {updateSettings.isPending
            ? "Saving..."
            : "Save changes"}
        </Button>
      </div>
    </form>
  )
}