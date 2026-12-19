import { useState, type FormEvent } from "react"

import { Link, useNavigate } from "react-router-dom"

import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react"

import { motion } from "motion/react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { getErrorMessage } from "@/shared/api/api-error"

import { authApi } from "../api/auth-api"

import type { RegisterRequest } from "../types/auth-types"

import { PasswordStrength } from "../components/PasswordStrength"


export function RegisterPage() {
  const navigate = useNavigate()

  // Form state
  const [username, setUsername] = useState("")

  const [email, setEmail] = useState("")

  const [password, setPassword] = useState("")

  const [confirmPassword, setConfirmPassword] =
    useState("")

  // Interface state
  const [showPassword, setShowPassword] =
    useState(false)

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState<string | null>(null)


  const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword


  const passwordsMismatch =
    confirmPassword.length > 0 &&
    password !== confirmPassword


  function validateForm(): string | null {
    const normalizedUsername = username.trim()

    if (
      normalizedUsername.length < 3 ||
      normalizedUsername.length > 100
    ) {
      return "Username must contain between 3 and 100 characters."
    }

    if (!email.trim()) {
      return "Email address is required."
    }

    if (
      password.length < 8 ||
      password.length > 128
    ) {
      return "Password must contain between 8 and 128 characters."
    }

    if (password !== confirmPassword) {
      return "Passwords do not match."
    }

    return null
  }


  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (loading) return

    setError(null)

    const validationError = validateForm()

    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)

    try {
      const payload: RegisterRequest = {
        username: username.trim(),
        email: email.trim(),
        password,
      }

      await authApi.register(payload)

      toast.success("Account created successfully!", {
        description: "You can now sign in to your workspace.",
      })

      navigate("/login", {
        replace: true,
      })

    } catch (error) {
      setError(getErrorMessage(error))

    } finally {
      setLoading(false)
    }
  }


  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="w-full"
    >
      {/* Header */}
      <div className="mb-8">
        <h1
          className="text-3xl font-semibold
                     tracking-tight sm:text-4xl"
        >
          Create your account
        </h1>

        <p className="mt-3 text-muted-foreground">
          Start your creative journey with Qwen Studio.
        </p>
      </div>


      {/* Registration form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >

        {/* Error message */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3
                       rounded-xl border
                       border-destructive/30
                       bg-destructive/10 p-4
                       text-sm text-destructive"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
            />

            <span>{error}</span>
          </div>
        )}


        {/* Username */}
        <div className="space-y-2">
          <label
            htmlFor="username"
            className="text-sm font-medium"
          >
            Username
          </label>

          <div className="relative">
            <UserRound
              className="pointer-events-none absolute
                         left-4 top-1/2 size-4
                         -translate-y-1/2
                         text-muted-foreground"
            />

            <Input
              id="username"
              type="text"
              placeholder="Choose a username"
              value={username}
              onChange={(event) =>
                setUsername(event.target.value)
              }
              autoComplete="username"
              minLength={3}
              maxLength={100}
              required
              disabled={loading}
              className="h-12 rounded-xl pl-11"
            />
          </div>
        </div>


        {/* Email */}
        <div className="space-y-2">
          <label
            htmlFor="email"
            className="text-sm font-medium"
          >
            Email address
          </label>

          <div className="relative">
            <Mail
              className="pointer-events-none absolute
                         left-4 top-1/2 size-4
                         -translate-y-1/2
                         text-muted-foreground"
            />

            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              autoComplete="email"
              required
              disabled={loading}
              className="h-12 rounded-xl pl-11"
            />
          </div>
        </div>


        {/* Password */}
        <div className="space-y-2">
          <label
            htmlFor="password"
            className="text-sm font-medium"
          >
            Password
          </label>

          <div className="relative">
            <LockKeyhole
              className="pointer-events-none absolute
                         left-4 top-1/2 size-4
                         -translate-y-1/2
                         text-muted-foreground"
            />

            <Input
              id="password"
              type={
                showPassword ? "text" : "password"
              }
              placeholder="Create a password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              disabled={loading}
              className="h-12 rounded-xl pl-11 pr-12"
            />

            <button
              type="button"
              onClick={() =>
                setShowPassword(!showPassword)
              }
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
              className="absolute right-4 top-1/2
                         -translate-y-1/2 rounded
                         text-muted-foreground
                         transition-colors
                         hover:text-foreground
                         focus-visible:outline-2"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>

          <PasswordStrength password={password} />
        </div>


        {/* Confirm password */}
        <div className="space-y-2">
          <label
            htmlFor="confirm-password"
            className="text-sm font-medium"
          >
            Confirm password
          </label>

          <div className="relative">
            <LockKeyhole
              className="pointer-events-none absolute
                         left-4 top-1/2 size-4
                         -translate-y-1/2
                         text-muted-foreground"
            />

            <Input
              id="confirm-password"
              type={
                showConfirmPassword
                  ? "text"
                  : "password"
              }
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              autoComplete="new-password"
              maxLength={128}
              required
              disabled={loading}
              aria-invalid={passwordsMismatch}
              className={`h-12 rounded-xl pl-11 pr-12
                          ${
                            passwordsMismatch
                              ? "border-destructive"
                              : ""
                          }
                          ${
                            passwordsMatch
                              ? "border-green-500"
                              : ""
                          }`}
            />

            <button
              type="button"
              onClick={() =>
                setShowConfirmPassword(
                  !showConfirmPassword
                )
              }
              aria-label={
                showConfirmPassword
                  ? "Hide confirmation password"
                  : "Show confirmation password"
              }
              className="absolute right-4 top-1/2
                         -translate-y-1/2 rounded
                         text-muted-foreground
                         transition-colors
                         hover:text-foreground
                         focus-visible:outline-2"
            >
              {showConfirmPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>

          {passwordsMatch && (
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="size-3.5 text-green-500"
              />

              <span className="text-xs text-green-500">
                Passwords match
              </span>
            </div>
          )}

          {passwordsMismatch && (
            <div className="flex items-center gap-2">
              <AlertCircle
                className="size-3.5 text-destructive"
              />

              <span className="text-xs text-destructive">
                Passwords do not match
              </span>
            </div>
          )}
        </div>


        {/* Submit button */}
        <Button
          type="submit"
          disabled={loading || passwordsMismatch}
          className="h-12 w-full rounded-xl
                     text-sm font-semibold
                     transition-all
                     active:scale-[0.98]"
        >
          {loading ? (
            <>
              <LoaderCircle
                className="mr-2 size-4 animate-spin"
              />

              Creating your account...
            </>
          ) : (
            <>
              Create account

              <ArrowRight className="ml-2 size-4" />
            </>
          )}
        </Button>
      </form>


      {/* Login link */}
      <p
        className="mt-8 text-center text-sm
                   text-muted-foreground"
      >
        Already have an account?{" "}

        <Link
          to="/login"
          className="font-semibold text-primary
                     transition-colors hover:underline"
        >
          Sign in
        </Link>
      </p>
    </motion.div>
  )
}