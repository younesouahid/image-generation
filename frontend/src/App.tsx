import { useEffect, useState } from "react"

import {
  Sparkles,
  Moon,
  Sun,
  ArrowUp,
  Image,
  MessageSquare,
} from "lucide-react"

import { motion } from "motion/react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import BackendStatus from "@/features/health/components/BackendStatus"

type Theme = "light" | "dark"

function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    return localStorage.getItem("qwen-theme") === "light"
      ? "light"
      : "dark"
  })

  const [prompt, setPrompt] = useState("")
  const [preview, setPreview] = useState("")

  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      theme === "dark"
    )

    localStorage.setItem("qwen-theme", theme)
  }, [theme])

  function toggleTheme() {
    setTheme((currentTheme) =>
      currentTheme === "dark" ? "light" : "dark"
    )
  }

  function previewPrompt() {
    if (!prompt.trim()) return

    setPreview(prompt.trim())
  }

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* Navigation */}

      <header className="flex h-16 items-center justify-between border-b border-border px-6 md:px-10">

        <div className="flex items-center gap-3">

          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Sparkles className="size-5" />
          </div>

          <span className="font-semibold tracking-tight">
            Qwen Creative Studio
          </span>

        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? (
            <Sun className="size-4" />
          ) : (
            <Moon className="size-4" />
          )}
        </Button>

      </header>

      {/* Main content */}

      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl flex-col justify-center px-6 py-16">

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-8"
        >

          <div className="space-y-4 text-center">

            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              <Sparkles className="size-8" />
            </div>

            <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">
              What will you create today?
            </h1>

            <p className="text-muted-foreground">
              Your workspace for creative conversations
              and AI-powered image generation.
            </p>

          </div>

          {/* Prompt suggestions */}

          <div className="grid gap-3 sm:grid-cols-2">

            <Button
              variant="outline"
              className="h-auto justify-start rounded-xl p-5 text-left"
              onClick={() =>
                setPrompt(
                  "Generate a cinematic futuristic city at sunset."
                )
              }
            >
              <Image className="!size-5 text-primary" />
              Create an image
            </Button>

            <Button
              variant="outline"
              className="h-auto justify-start rounded-xl p-5 text-left"
              onClick={() =>
                setPrompt(
                  "Help me brainstorm creative project ideas."
                )
              }
            >
              <MessageSquare className="!size-5 text-primary" />
              Start a conversation
            </Button>

          </div>

          {/* Message composer */}

          <Card className="gap-3 rounded-2xl p-3 shadow-sm">

            <Textarea
              value={prompt}
              onChange={(event) =>
                setPrompt(event.target.value)
              }
              placeholder="Describe what you want to create..."
              aria-label="Your prompt"
              className="min-h-24 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
            />

            <div className="flex items-center justify-between">

              <span className="px-2 text-sm text-muted-foreground">
                Prompt preview
              </span>

              <Button
                onClick={previewPrompt}
                disabled={!prompt.trim()}
                className="rounded-xl"
              >
                Preview
                <ArrowUp className="size-4" />
              </Button>

            </div>

          </Card>

          {preview && (
            <Card className="rounded-xl p-5">
              <p className="text-sm font-medium">
                Your prompt
              </p>

              <p className="text-muted-foreground">
                {preview}
              </p>
            </Card>
          )}

          <BackendStatus />

        </motion.div>

      </main>

    </div>
  )
}

export default App