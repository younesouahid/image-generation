import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import { QueryClientProvider } from "@tanstack/react-query"

import { queryClient } from "@/shared/query/query-client"

import "./index.css"
import App from "./App.tsx"

// Initialize the application theme.
const savedTheme = localStorage.getItem("theme")

document.documentElement.classList.toggle(
  "dark",
  savedTheme !== "light"
)

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
)