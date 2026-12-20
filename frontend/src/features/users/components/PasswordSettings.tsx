import { useRef, useState } from "react"
import type { FormEvent } from "react"

import {
  ShieldCheck,
  Eye,
  EyeOff,
  LockKeyhole,
  Loader2,
  Info,
  CheckCircle2,
} from "lucide-react"

import { toast } from "sonner"

import { Button } from "@/components/ui/button"

import { userApi } from "../api/user-api"

import { useAuthStore } from
  "@/features/auth/store/auth-store"

import { logoutSession } from
  "@/features/auth/services/auth-session"


interface PasswordInputProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: "current-password" | "new-password"
  minLength?: number
  maxLength?: number
  placeholder?: string
}

function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete,
  minLength,
  maxLength,
  placeholder,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="text-sm font-medium"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          placeholder={placeholder}
          required
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className="
            h-11 w-full rounded-lg
            border border-border bg-background
            px-3 pr-11 text-sm outline-none
            transition-colors focus:border-primary
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
        />

        <button
          type="button"
          aria-label={
            visible ? `Hide ${label}` : `Show ${label}`
          }
          aria-pressed={visible}
          onClick={() =>
            setVisible((previous) => !previous)
          }
          className="
            absolute right-3 top-1/2
            -translate-y-1/2 rounded-md p-1
            text-muted-foreground
            transition-colors hover:text-foreground
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-ring
          "
        >
          {visible ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </button>
      </div>
    </div>
  )
}


function getPasswordError(status?: number): string {
  switch (status) {
    case 400:
    case 403:
      return "Password change was rejected. Check your current password."

    case 401:
      return "Your current password was not accepted or your session has expired."

    case 422:
      return "Please check the password requirements."

    case 429:
      return "Too many attempts. Please try again later."

    default:
      return "Unable to change your password. Please try again."
  }
}


export function PasswordSettings() {
  const [currentPassword, setCurrentPassword] =
    useState("")

  const [newPassword, setNewPassword] =
    useState("")

  const [confirmPassword, setConfirmPassword] =
    useState("")

  const [isSubmitting, setIsSubmitting] =
    useState(false)

  const submissionLock = useRef(false)

  // Validation

  const validLength =
    newPassword.length >= 8 &&
    newPassword.length <= 128

  const passwordsMatch =
    newPassword.length > 0 &&
    newPassword === confirmPassword

  const differentPassword =
    newPassword !== currentPassword

  const hasChanges =
    currentPassword.length > 0 ||
    newPassword.length > 0 ||
    confirmPassword.length > 0

  const canSubmit =
    currentPassword.length > 0 &&
    validLength &&
    passwordsMatch &&
    differentPassword &&
    !isSubmitting

  function resetForm() {
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!canSubmit || submissionLock.current) {
      return
    }

    submissionLock.current = true
    setIsSubmitting(true)

    const sessionVersion =
      useAuthStore.getState().sessionVersion

    try {
      // Send only the fields required by the API.

      const result: unknown =
        await userApi.changePassword({
          current_password: currentPassword,
          new_password: newPassword,
        })

      // Do not modify a different authenticated session.

      if (
        useAuthStore.getState().sessionVersion !==
        sessionVersion
      ) {
        return
      }

      // Also support an API method returning
      // a raw Fetch Response.

      if (
        result instanceof Response &&
        !result.ok
      ) {
        toast.error(
          getPasswordError(result.status)
        )

        return
      }

      resetForm()

      toast.success(
        "Password updated. Please sign in again."
      )

      // Sign out after successful password change.

      try {
        await logoutSession()
      } catch {
        if (
          useAuthStore.getState().sessionVersion ===
          sessionVersion
        ) {
          useAuthStore.getState().clearSession()
        }
      }

    } catch (error) {
      const status =
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        typeof error.status === "number"
          ? error.status
          : undefined

      toast.error(getPasswordError(status))

    } finally {
      submissionLock.current = false
      setIsSubmitting(false)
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

      <div className="
        mb-6 flex items-center gap-3
      ">
        <div className="
          rounded-xl bg-primary/10
          p-3 text-primary
        ">
          <ShieldCheck className="size-5" />
        </div>

        <div>
          <h2 className="font-semibold">
            Password & security
          </h2>

          <p className="
            text-sm text-muted-foreground
          ">
            Update your account password.
          </p>
        </div>
      </div>

      {/* Password fields */}

      <fieldset
        disabled={isSubmitting}
        className="min-w-0 space-y-5"
      >
        <PasswordInput
          id="current-password"
          label="Current password"
          value={currentPassword}
          onChange={setCurrentPassword}
          autoComplete="current-password"
          placeholder="Enter current password"
        />

        <div className="space-y-2">
          <PasswordInput
            id="new-password"
            label="New password"
            value={newPassword}
            onChange={setNewPassword}
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            placeholder="Enter new password"
          />

          <p className="
            flex items-center gap-1.5
            text-xs text-muted-foreground
          ">
            {validLength && (
              <CheckCircle2 className="
                size-3.5 text-emerald-500
              "/>
            )}

            Must contain between
            8 and 128 characters.
          </p>

          {newPassword.length > 0 &&
            !differentPassword && (
            <p className="text-xs text-destructive">
              The new password must be different
              from your current password.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <PasswordInput
            id="confirm-password"
            label="Confirm new password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            maxLength={128}
            placeholder="Repeat your new password"
          />

          {confirmPassword.length > 0 && (
            passwordsMatch ? (
              <p className="
                flex items-center gap-1.5
                text-xs text-emerald-600
                dark:text-emerald-400
              ">
                <CheckCircle2 className="size-3.5" />

                Passwords match.
              </p>
            ) : (
              <p className="text-xs text-destructive">
                Passwords do not match.
              </p>
            )
          )}
        </div>
      </fieldset>

      {/* Information */}

      <div className="
        mt-6 flex items-start gap-3
        rounded-xl border border-border
        bg-muted/40 p-4
      ">
        <Info className="
          mt-0.5 size-4 shrink-0
          text-muted-foreground
        "/>

        <p className="
          text-xs leading-relaxed
          text-muted-foreground
        ">
          After changing your password,
          you will be signed out and will
          need to sign in again using your
          new password.
        </p>
      </div>

      {/* Form actions */}

      <div className="
        mt-6 flex flex-wrap
        items-center justify-end gap-3
      ">
        <Button
          type="button"
          variant="outline"
          disabled={
            !hasChanges || isSubmitting
          }
          onClick={resetForm}
        >
          Reset
        </Button>

        <Button
          type="submit"
          disabled={!canSubmit}
        >
          {isSubmitting ? (
            <Loader2 className="
              mr-2 size-4 animate-spin
            "/>
          ) : (
            <LockKeyhole className="
              mr-2 size-4
            "/>
          )}

          {isSubmitting
            ? "Updating password..."
            : "Change password"}
        </Button>
      </div>
    </form>
  )
}