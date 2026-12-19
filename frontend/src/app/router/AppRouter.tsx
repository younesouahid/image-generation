import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom"

import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute"

import { GuestRoute } from "@/features/auth/components/GuestRoute"

import { AuthLayout } from "@/features/auth/layouts/AuthLayout"

import { LoginPage } from "@/features/auth/pages/LoginPage"

import { RegisterPage } from "@/features/auth/pages/RegisterPage"

import { WorkspacePage } from "@/features/workspace/pages/WorkspacePage"

import { ChatPage } from "@/features/chats/pages/ChatPage"

import { PlaceholderPage } from "@/shared/components/PlaceholderPage"

import { AppLayout } from "@/app/layouts/AppLayout"


export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Root redirect */}
        <Route
          path="/"
          element={<Navigate to="/app" replace />}
        />


        {/* Guest routes */}
        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>

            <Route
              path="/login"
              element={<LoginPage />}
            />

            <Route
              path="/register"
              element={<RegisterPage />}
            />

          </Route>
        </Route>


        {/* Protected application */}
        <Route element={<ProtectedRoute />}>

          <Route path="/app" element={<AppLayout />}>

            {/* Workspace */}
            <Route
              index
              element={<WorkspacePage />}
            />

            {/* Conversations */}
            <Route
              path="chat/:chatId"
              element={<ChatPage />}
            />

            {/* Image gallery */}
            <Route
              path="gallery"
              element={
                <PlaceholderPage
                  title="Image gallery"
                  description="Your generated images will appear here once the gallery is implemented."
                />
              }
            />

            {/* User settings */}
            <Route
              path="settings"
              element={
                <PlaceholderPage
                  title="Settings"
                  description="Profile and AI generation settings will be available here."
                />
              }
            />

          </Route>

        </Route>


        {/* Unknown routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  )
}