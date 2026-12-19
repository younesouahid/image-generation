import {
  authenticatedRequest,
  authenticatedFetch,
} from "@/shared/api/authenticated-client"

import type {
  UserResponse,
  UserUpdate,
  ChangePasswordRequest,
} from "@/shared/api/api-types"


export const userApi = {

  getProfile(): Promise<UserResponse> {

    return authenticatedRequest<UserResponse>(
      "/users/me"
    )
  },


  updateProfile(
    data: UserUpdate
  ): Promise<UserResponse> {

    return authenticatedRequest<UserResponse>(
      "/users/me",
      {
        method: "PATCH",
        json: data,
      }
    )
  },


  async changePassword(
    data: ChangePasswordRequest
  ): Promise<void> {

    await authenticatedFetch(
      "/users/me/password",
      {
        method: "PATCH",
        json: data,
      }
    )
  },

}