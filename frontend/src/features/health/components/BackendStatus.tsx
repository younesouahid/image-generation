import { useState } from "react"

import {
  Activity,
  CheckCircle2,
  LoaderCircle,
  CircleAlert,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

import {
  getHealth,
  type HealthResponse,
} from "../api/health-api"

import { getErrorMessage } from "@/shared/api/api-error"


export default function BackendStatus() {
  const [health, setHealth] =
    useState<HealthResponse | null>(null)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState("")

  async function checkBackend() {
    setLoading(true)
    setError("")
    setHealth(null)

    try {
      const result = await getHealth()

      setHealth(result)
    } catch (error) {
      setError(getErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  const healthy =
    health?.status === "UP"
    && health.database === "CONNECTED"

  return (
    <Card className="gap-4 rounded-xl p-5">

      <div className="flex items-center justify-between">

        <div className="flex items-center gap-3">

          <Activity className="size-5 text-primary" />

          <span className="font-medium">
            Backend connection
          </span>

        </div>

        {health && (
          <Badge variant={healthy ? "default" : "destructive"}>
            {healthy ? "Connected" : health.status}
          </Badge>
        )}

      </div>

      {health && (
        <div className="space-y-2 text-sm">

          <div className="flex items-center gap-2">

            {healthy ? (
              <CheckCircle2 className="size-4 text-emerald-500" />
            ) : (
              <CircleAlert className="size-4 text-amber-500" />
            )}

            Database: {health.database}

          </div>

          <p className="text-muted-foreground">
            Models directory:{" "}
            {health.models_directory_exists
              ? "Available"
              : "Missing"}
          </p>

        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-sm text-destructive">

          <CircleAlert className="size-4" />

          {error}

        </div>
      )}

      <Button
        variant="outline"
        onClick={checkBackend}
        disabled={loading}
      >
        {loading && (
          <LoaderCircle className="size-4 animate-spin" />
        )}

        {loading
          ? "Checking connection..."
          : "Check backend"}

      </Button>

    </Card>
  )
}