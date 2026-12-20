import {
  Settings2,
  AlertCircle,
  RefreshCw,
  Loader2,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import { useSettings } from "../hooks/use-settings"
import { AISettingsForm } from "../components/AISettingsForm"

import { getErrorMessage } from "@/shared/api/api-error"

import { AppearanceSettings } from
  "../components/AppearanceSettings"

import { ProfileSettings } from
  "@/features/users/components/ProfileSettings"

  import { PasswordSettings } from
  "@/features/users/components/PasswordSettings"


export function SettingsPage() {
  const settings = useSettings()

  return (
    <div className="
      mx-auto w-full max-w-4xl
      px-4 py-8 sm:px-8
    ">
      {/* Page heading */}

      <div className="mb-8 flex items-center gap-4">
        <div className="
          rounded-2xl bg-primary/10
          p-4 text-primary
        ">
          <Settings2 className="size-7" />
        </div>

        <div>
          <h1 className="
            text-2xl font-semibold tracking-tight
          ">
            Settings
          </h1>

          <p className="
            mt-1 text-sm text-muted-foreground
          ">
            Personalize your Qwen Creative Studio.
          </p>
        </div>
      </div>

      <div className="mb-6 space-y-6">
  <ProfileSettings />

  <PasswordSettings />
</div>

      {/* Loading state */}

      {settings.isPending && (
        <div className="
          flex min-h-64 items-center
          justify-center rounded-2xl
          border border-border bg-card
        ">
          <div className="
            flex items-center gap-3
            text-sm text-muted-foreground
          ">
            <Loader2 className="
              size-5 animate-spin text-primary
            "/>

            Loading settings...
          </div>
        </div>
      )}

      {/* Error state */}

      {settings.isError && !settings.data && (
        <div className="
          flex flex-col items-center
          rounded-2xl border border-border
          bg-card px-6 py-12 text-center
        ">
          <AlertCircle className="
            mb-4 size-8 text-destructive
          "/>

          <h2 className="font-semibold">
            Unable to load settings
          </h2>

          <p className="
            mt-2 text-sm text-muted-foreground
          ">
            {getErrorMessage(settings.error)}
          </p>

          <Button
            variant="outline"
            className="mt-5"
            onClick={() => settings.refetch()}
          >
            <RefreshCw className="mr-2 size-4" />
            Try again
          </Button>
        </div>
      )}

      {/* Settings content */}

      {settings.data && (
  <div className="space-y-6">
    <AppearanceSettings
      theme={settings.data.theme}
    />

    <AISettingsForm
      key={settings.data.id}
      settings={settings.data}
    />
  </div>
)}
    </div>
  )
}