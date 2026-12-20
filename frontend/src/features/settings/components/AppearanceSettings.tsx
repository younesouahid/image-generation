import {
  Sun,
  Moon,
  Monitor,
  Palette,
  CheckCircle2,
} from "lucide-react"

import type { LucideIcon } from "lucide-react"

import { toast } from "sonner"

import type { Theme } from "@/shared/api/api-types"

import { getErrorMessage } from "@/shared/api/api-error"

import {
  useUpdateSettings,
  useSettingsSaving,
} from "../hooks/use-settings"

interface AppearanceSettingsProps {
  theme: Theme
}

interface ThemeOption {
  value: Theme
  label: string
  description: string
  icon: LucideIcon
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    value: "LIGHT",
    label: "Light",
    description: "Clean and bright",
    icon: Sun,
  },
  {
    value: "DARK",
    label: "Dark",
    description: "Comfortable in low light",
    icon: Moon,
  },
  {
    value: "SYSTEM",
    label: "System",
    description: "Follow your device",
    icon: Monitor,
  },
]

export function AppearanceSettings({
  theme,
}: AppearanceSettingsProps) {
  const updateSettings = useUpdateSettings()
  const isSaving = useSettingsSaving()

  async function handleThemeChange(value: Theme) {
    if (value === theme || isSaving) {
      return
    }

    try {
      await updateSettings.mutateAsync({
        theme: value,
      })

      toast.success("Appearance updated")
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <section className="
      rounded-2xl border border-border
      bg-card p-5 shadow-sm sm:p-6
    ">
      <div className="mb-6 flex items-center gap-3">
        <div className="
          rounded-xl bg-primary/10
          p-3 text-primary
        ">
          <Palette className="size-5" />
        </div>

        <div>
          <h2 className="font-semibold">
            Appearance
          </h2>

          <p className="text-sm text-muted-foreground">
            Customize how your workspace looks.
          </p>
        </div>
      </div>

      <div className="
        grid grid-cols-1 gap-3
        sm:grid-cols-3
      ">
        {THEME_OPTIONS.map((option) => {
          const Icon = option.icon

          const isSelected =
            theme === option.value

          return (
            <button
              key={option.value}
              type="button"
              disabled={isSaving}
              aria-pressed={isSelected}
              onClick={() =>
                handleThemeChange(option.value)
              }
              className={`
                relative flex flex-col items-start
                gap-3 rounded-xl border p-4
                text-left transition-all
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-ring
                disabled:opacity-60
                ${
                  isSelected
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/40 hover:bg-muted/50"
                }
              `}
            >
              <div className="
                flex w-full items-center
                justify-between
              ">
                <Icon className={`
                  size-6
                  ${
                    isSelected
                      ? "text-primary"
                      : "text-muted-foreground"
                  }
                `}/>

                {isSelected && (
                  <CheckCircle2 className="
                    size-5 text-primary
                  "/>
                )}
              </div>

              <div>
                <p className="text-sm font-medium">
                  {option.label}
                </p>

                <p className="
                  mt-1 text-xs
                  text-muted-foreground
                ">
                  {option.description}
                </p>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}