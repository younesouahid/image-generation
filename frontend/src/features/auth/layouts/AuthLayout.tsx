import { Outlet } from "react-router-dom"

import {
  Sparkles,
  ImagePlus,
  MessageSquare,
  ShieldCheck,
} from "lucide-react"

export function AuthLayout() {
  return (
    <main
      className="grid min-h-screen bg-background
                 text-foreground lg:grid-cols-2"
    >
      {/* Brand and visual section */}
      <section
        className="relative hidden overflow-hidden
                   border-r border-border bg-[#15111f]
                   p-12 text-white lg:flex lg:flex-col"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute
                     -right-32 -top-32 size-[500px]
                     rounded-full bg-violet-600/20
                     blur-[120px]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute
                     -bottom-48 -left-32 size-[500px]
                     rounded-full bg-indigo-600/15
                     blur-[120px]"
        />

        <div
          className="relative flex items-center gap-3"
        >
          <div
            className="flex size-11 items-center
                       justify-center rounded-xl
                       bg-violet-600 shadow-lg
                       shadow-violet-900/30"
          >
            <Sparkles className="size-6" />
          </div>

          <span className="text-xl font-semibold">
            Qwen Studio
          </span>
        </div>

        <div className="relative my-auto max-w-xl">
          <h1
            className="text-5xl font-semibold
                       leading-tight tracking-tight
                       xl:text-6xl"
          >
            Imagine it.
            <span className="block text-violet-400">
              Create it.
            </span>
          </h1>

          <p
            className="mt-6 max-w-md text-lg
                       leading-relaxed text-zinc-400"
          >
            Your local AI workspace for creative
            conversations and image generation.
          </p>

          <div className="mt-10 grid gap-3 xl:grid-cols-2">
            <div
              className="rounded-2xl border
                         border-white/10 bg-white/5 p-5"
            >
              <MessageSquare
                className="mb-4 size-6 text-violet-400"
              />

              <h2 className="font-medium">
                Intelligent conversations
              </h2>

              <p className="mt-2 text-sm text-zinc-400">
                Powered by Qwen 2.5
              </p>
            </div>

            <div
              className="rounded-2xl border
                         border-white/10 bg-white/5 p-5"
            >
              <ImagePlus
                className="mb-4 size-6 text-violet-400"
              />

              <h2 className="font-medium">
                Image generation
              </h2>

              <p className="mt-2 text-sm text-zinc-400">
                Powered by Qwen Image
              </p>
            </div>
          </div>
        </div>

        <div
          className="relative flex items-center gap-2
                     text-sm text-zinc-400"
        >
          <ShieldCheck className="size-4" />

          Local AI. Your creative workspace.
        </div>
      </section>

      {/* Authentication form section */}
      <section
        className="flex min-h-screen flex-col
                   items-center justify-center
                   px-6 py-12 sm:px-12"
      >
        <div
          className="mb-10 flex items-center
                     gap-3 lg:hidden"
        >
          <div
            className="flex size-11 items-center
                       justify-center rounded-xl
                       bg-primary text-primary-foreground"
          >
            <Sparkles className="size-6" />
          </div>

          <span className="text-xl font-semibold">
            Qwen Studio
          </span>
        </div>

        <div className="w-full max-w-md">
          <Outlet />
        </div>

      </section>
    </main>
  )
}