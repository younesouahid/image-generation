import { useState } from "react"
import type { FormEvent } from "react"

import {
  UserRound,
  Save,
  Loader2,
  AlertCircle,
  RefreshCw,
  Lock,
  Link2,
  Trash2,
} from "lucide-react"

import { toast } from "sonner"

import { Button } from
  "@/components/ui/button"

import type {
  UserResponse,
  UserUpdate,
} from "@/shared/api/api-types"

import { getErrorMessage } from
  "@/shared/api/api-error"

import {
  useProfile,
  useUpdateProfile,
} from "../hooks/use-profile"

import { UserAvatar } from "./UserAvatar"

import { getValidAvatarUrl } from
  "../utils/avatar-url"


const inputClassName = `
  h-11 w-full rounded-lg
  border border-border bg-background
  px-3 text-sm outline-none
  transition-colors focus:border-primary
  disabled:cursor-not-allowed
  disabled:opacity-60
`

interface ProfileFormProps {
  profile: UserResponse
}

function ProfileForm({
  profile,
}: ProfileFormProps) {
  const [username, setUsername] = useState(
    profile.username
  )

  const [avatarUrl, setAvatarUrl] = useState(
    profile.avatar_url ?? ""
  )

  const updateProfile = useUpdateProfile()

  const normalizedUsername = username.trim()

  const normalizedAvatarUrl =
    avatarUrl.trim() || null

  const usernameChanged =
    normalizedUsername !== profile.username

  const avatarChanged =
    normalizedAvatarUrl !==
    (profile.avatar_url || null)

  const hasChanges =
    usernameChanged || avatarChanged

  const validUsername =
    normalizedUsername.length >= 3 &&
    normalizedUsername.length <= 100

  const validAvatar =
    !avatarChanged ||
    normalizedAvatarUrl === null ||
    getValidAvatarUrl(normalizedAvatarUrl) !== null

  function resetForm() {
    setUsername(profile.username)
    setAvatarUrl(profile.avatar_url ?? "")
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (
      !hasChanges ||
      !validUsername ||
      !validAvatar ||
      updateProfile.isPending
    ) {
      return
    }

    const payload: UserUpdate = {}

    if (usernameChanged) {
      payload.username = normalizedUsername
    }

    if (avatarChanged) {
      payload.avatar_url = normalizedAvatarUrl
    }

    try {
      const updatedUser =
        await updateProfile.mutateAsync(payload)

      setUsername(updatedUser.username)

      setAvatarUrl(
        updatedUser.avatar_url ?? ""
      )

      if (
        avatarChanged &&
        normalizedAvatarUrl === null &&
        updatedUser.avatar_url
      ) {
        toast.error(
          "The server did not remove your profile picture."
        )

        return
      }

      toast.success("Profile updated successfully")
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="
        rounded-2xl border border-border
        bg-card p-5 shadow-sm sm:p-6
      "
    >
      {/* Section heading */}

      <div className="mb-6 flex items-center gap-3">
        <div className="
          rounded-xl bg-primary/10
          p-3 text-primary
        ">
          <UserRound className="size-5" />
        </div>

        <div>
          <h2 className="font-semibold">
            Your profile
          </h2>

          <p className="text-sm text-muted-foreground">
            Manage your personal account information.
          </p>
        </div>
      </div>

      {/* Current profile */}

      <div className="
        mb-6 flex items-center gap-4
        rounded-xl border border-border
        bg-muted/30 p-4
      ">
        <UserAvatar
          user={profile}
          className="size-20 text-2xl"
        />

        <div className="min-w-0 space-y-1">
          <h3 className="
            truncate text-lg font-semibold
          ">
            {profile.username}
          </h3>

          <p className="
            truncate text-sm text-muted-foreground
          ">
            {profile.email}
          </p>

          <span className={`
            inline-flex items-center gap-1.5
            rounded-full px-2 py-1 text-xs
            ${
              profile.is_active
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "bg-red-500/10 text-red-600 dark:text-red-400"
            }
          `}>
            <span className={`
              size-1.5 rounded-full
              ${
                profile.is_active
                  ? "bg-emerald-500"
                  : "bg-red-500"
              }
            `}/>

            {profile.is_active
              ? "Active account"
              : "Inactive account"}
          </span>
        </div>
      </div>

      {/* Editable fields */}

      <fieldset
        disabled={updateProfile.isPending}
        className="min-w-0 space-y-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">

          {/* Username */}

          <div className="space-y-2">
            <label
              htmlFor="profile-username"
              className="text-sm font-medium"
            >
              Username
            </label>

            <input
              id="profile-username"
              type="text"
              autoComplete="username"
              minLength={3}
              maxLength={100}
              required
              value={username}
              onChange={(event) =>
                setUsername(event.target.value)
              }
              className={inputClassName}
            />

            {!validUsername && (
              <p className="text-xs text-destructive">
                Username must contain between
                3 and 100 characters.
              </p>
            )}
          </div>

          {/* Read-only email */}

          <div className="space-y-2">
            <label
              htmlFor="profile-email"
              className="text-sm font-medium"
            >
              Email address
            </label>

            <div className="relative">
              <input
                id="profile-email"
                type="email"
                value={profile.email}
                readOnly
                className={`
                  ${inputClassName}
                  bg-muted/50 pr-10
                  text-muted-foreground
                `}
              />

              <Lock className="
                absolute right-3 top-1/2
                size-4 -translate-y-1/2
                text-muted-foreground
              "/>
            </div>

            <p className="text-xs text-muted-foreground">
              Email address cannot be changed.
            </p>
          </div>
        </div>

        {/* Avatar URL */}

        <div className="space-y-2">
          <label
            htmlFor="profile-avatar"
            className="text-sm font-medium"
          >
            Profile picture URL
          </label>

          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Link2 className="
                absolute left-3 top-1/2
                size-4 -translate-y-1/2
                text-muted-foreground
              "/>

              <input
                id="profile-avatar"
                type="text"
                inputMode="url"
                placeholder="https://example.com/avatar.png"
                maxLength={500}
                value={avatarUrl}
                onChange={(event) =>
                  setAvatarUrl(event.target.value)
                }
                className={`
                  ${inputClassName} pl-10
                `}
              />
            </div>

            {avatarUrl && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Remove profile picture"
                title="Remove profile picture"
                onClick={() => setAvatarUrl("")}
                className="size-11 shrink-0"
              >
                <Trash2 className="
                  size-4 text-muted-foreground
                "/>
              </Button>
            )}
          </div>

          {!validAvatar ? (
            <p className="text-xs text-destructive">
              Enter a valid HTTP or HTTPS image URL.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Leave empty to display your initials.
            </p>
          )}
        </div>
      </fieldset>

      {/* Read-only account information */}

      <div className="
        mt-6 grid gap-4
        border-t border-border pt-5
        sm:grid-cols-3
      ">
        <div>
          <p className="text-xs text-muted-foreground">
            Account role
          </p>

          <p className="
            mt-1 text-sm font-medium capitalize
          ">
            {profile.role.toLowerCase()}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            Member since
          </p>

          <p className="mt-1 text-sm font-medium">
            {new Date(
              profile.created_at
            ).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            Account status
          </p>

          <p className={`
            mt-1 text-sm font-medium
            ${
              profile.is_active
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-destructive"
            }
          `}>
            {profile.is_active ? "Active" : "Inactive"}
          </p>
        </div>
      </div>

      {/* Form actions */}

      <div className="
        mt-6 flex flex-wrap
        items-center justify-end gap-3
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
            !hasChanges || updateProfile.isPending
          }
          onClick={resetForm}
        >
          Reset
        </Button>

        <Button
          type="submit"
          disabled={
            !hasChanges ||
            !validUsername ||
            !validAvatar ||
            updateProfile.isPending
          }
        >
          {updateProfile.isPending ? (
            <Loader2 className="
              mr-2 size-4 animate-spin
            "/>
          ) : (
            <Save className="mr-2 size-4" />
          )}

          {updateProfile.isPending
            ? "Saving..."
            : "Save profile"}
        </Button>
      </div>
    </form>
  )
}

export function ProfileSettings() {
  const profile = useProfile()

  if (profile.isPending) {
    return (
      <section className="
        flex min-h-48 items-center
        justify-center rounded-2xl
        border border-border bg-card
      ">
        <div className="
          flex items-center gap-3 text-sm
          text-muted-foreground
        ">
          <Loader2 className="
            size-5 animate-spin text-primary
          "/>

          Loading profile...
        </div>
      </section>
    )
  }

  if (profile.isError && !profile.data) {
    return (
      <section className="
        flex flex-col items-center
        rounded-2xl border border-border
        bg-card p-8 text-center
      ">
        <AlertCircle className="
          mb-3 size-8 text-destructive
        "/>

        <h2 className="font-semibold">
          Unable to load profile
        </h2>

        <p className="
          mt-2 text-sm text-muted-foreground
        ">
          {getErrorMessage(profile.error)}
        </p>

        <Button
          variant="outline"
          className="mt-4"
          onClick={() => profile.refetch()}
        >
          <RefreshCw className="mr-2 size-4" />
          Retry
        </Button>
      </section>
    )
  }

  if (!profile.data) {
    return null
  }

  return (
    <ProfileForm
      key={profile.data.id}
      profile={profile.data}
    />
  )
}