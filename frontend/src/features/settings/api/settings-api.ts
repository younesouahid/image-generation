import {
  authenticatedRequest,
} from "@/shared/api/authenticated-client"

import type {
  SettingsResponse,
  SettingsUpdate,
} from "@/shared/api/api-types"


export const settingsApi = {

  getSettings(): Promise<SettingsResponse> {

    return authenticatedRequest<SettingsResponse>(
      "/settings"
    )
  },


  updateSettings(
    data: SettingsUpdate
  ): Promise<SettingsResponse> {

    return authenticatedRequest<SettingsResponse>(
      "/settings",
      {
        method: "PATCH",
        json: data,
      }
    )
  },

}