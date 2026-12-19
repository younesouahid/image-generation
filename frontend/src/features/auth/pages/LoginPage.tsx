import { useState, type FormEvent } from "react"

import { Link, useNavigate } from "react-router-dom"

import {
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  Mail,
  LockKeyhole,
  AlertCircle,
} from "lucide-react"

import { motion } from "motion/react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { getErrorMessage } from "@/shared/api/api-error"

import { loginSession } from "../services/auth-session"

export function LoginPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState("")

  const [password, setPassword] = useState("")

  const [showPassword, setShowPassword] = useState(false)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (loading) return

    setError(null)
    setLoading(true)

    try {
      await loginSession({
        email: email.trim(),
        password,
      })

      navigate("/app", {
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
          Welcome back
        </h1>

        <p className="mt-3 text-muted-foreground">
          Sign in to continue to your creative workspace.
        </p>
      </div>

      {/* Login form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        {/* Error message */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl
                       border border-destructive/30
                       bg-destructive/10 p-4
                       text-sm text-destructive"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
            />

            <span>{error}</span>
          </div>
        )}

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
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              autoComplete="current-password"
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
        </div>

        {/* Submit button */}
        <Button
          type="submit"
          disabled={loading}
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

              Signing in...
            </>
          ) : (
            <>
              Sign in

              <ArrowRight className="ml-2 size-4" />
            </>
          )}
        </Button>
      </form>

      {/* Register link */}
      <p
        className="mt-8 text-center text-sm
                   text-muted-foreground"
      >
        Don't have an account?{" "}

        <Link
          to="/register"
          className="font-semibold text-primary
                     transition-colors hover:underline"
        >
          Create an account
        </Link>
      </p>
    </motion.div>
  )
}