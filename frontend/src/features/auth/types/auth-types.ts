import type {
  components,
  paths,
} from "@/shared/api/schema"

export type LoginRequest =
  components["schemas"]["LoginRequest"]

export type RegisterRequest =
  components["schemas"]["RegisterRequest"]

export type RefreshTokenRequest =
  components["schemas"]["RefreshTokenRequest"]

export type TokenResponse =
  components["schemas"]["TokenResponse"]

export type UserResponse =
  components["schemas"]["UserResponse"]

export type UserRole =
  components["schemas"]["UserRole"]


// Infer registration response from the OpenAPI endpoint

type RegisterResponses =
  paths["/api/v1/auth/register"]["post"]["responses"]

type JsonResponse<T> =
  T extends {
    content: {
      "application/json": infer Body
    }
  }
    ? Body
    : never

export type RegisterResponse = JsonResponse<
  RegisterResponses[
    Extract<keyof RegisterResponses, 200 | 201>
  ]
>