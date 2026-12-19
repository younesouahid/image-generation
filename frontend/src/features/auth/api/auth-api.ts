import {
  apiFetch,
  apiRequest,
} from "@/shared/api/http-client"

import type {
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  RefreshTokenRequest,
  TokenResponse,
  UserResponse,
} from "../types/auth-types"


export const authApi = {

  register(data: RegisterRequest): Promise<RegisterResponse> {

    return apiRequest<RegisterResponse>(
      "/auth/register",
      {
        method: "POST",
        json: data,
      }
    )
  },


  login(data: LoginRequest): Promise<TokenResponse> {

    return apiRequest<TokenResponse>(
      "/auth/login",
      {
        method: "POST",
        json: data,
      }
    )
  },


  refresh(data: RefreshTokenRequest): Promise<TokenResponse> {

    return apiRequest<TokenResponse>(
      "/auth/refresh",
      {
        method: "POST",
        json: data,
      }
    )
  },


  async logout(
    refreshToken: string,
    accessToken: string | null
  ): Promise<void> {

    await apiFetch(
      "/auth/logout",
      {
        method: "POST",
        token: accessToken,
        json: {
          refresh_token: refreshToken,
        },
      }
    )
  },


  getMe(accessToken: string): Promise<UserResponse> {

    return apiRequest<UserResponse>(
      "/users/me",
      {
        token: accessToken,
      }
    )
  },

}