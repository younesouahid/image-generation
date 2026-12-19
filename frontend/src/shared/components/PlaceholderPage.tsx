import { Construction } from "lucide-react"

import { Link } from "react-router-dom"

interface PlaceholderPageProps {
  title: string
  description: string
}

export function PlaceholderPage({
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <div
      className="flex min-h-full items-center
                 justify-center p-6"
    >
      <div className="max-w-md text-center">

        <div
          className="mx-auto mb-5 flex size-16
                     items-center justify-center
                     rounded-2xl bg-primary/10"
        >
          <Construction
            className="size-8 text-primary"
          />
        </div>

        <h1 className="text-2xl font-semibold">
          {title}
        </h1>

        <p
          className="mt-3 text-sm
                     text-muted-foreground"
        >
          {description}
        </p>

        <Link
          to="/app"
          className="mt-6 inline-flex rounded-xl
                     bg-primary px-5 py-3 text-sm
                     font-medium text-primary-foreground
                     transition-opacity hover:opacity-90"
        >
          Back to workspace
        </Link>

      </div>
    </div>
  )
}