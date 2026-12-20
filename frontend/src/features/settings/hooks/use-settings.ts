import {
  useQuery,
  useMutation,
  useQueryClient,
  useIsMutating,
} from "@tanstack/react-query"

import { settingsApi } from "../api/settings-api"
import { useAuthStore } from "@/features/auth/store/auth-store"
import { getQueryKeys } from "@/shared/query/query-keys"

import type {
  SettingsUpdate,
} from "@/shared/api/api-types"

export function useSettings() {
  const user = useAuthStore((state) => state.user)

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useQuery({
    queryKey: keys.settings.all,
    queryFn: () => settingsApi.getSettings(),
    enabled: Boolean(user),
    staleTime: 60_000,
  })
}

export function useSettingsSaving() {
  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useIsMutating({
    mutationKey: [...keys.settings.all, "update"],
  }) > 0
}

export function useUpdateSettings() {
  const queryClient = useQueryClient()

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useMutation({
    mutationKey: [...keys.settings.all, "update"],

    mutationFn: (data: SettingsUpdate) =>
      settingsApi.updateSettings(data),

    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: keys.settings.all,
      })
    },

    onSuccess: (updatedSettings) => {
      if (
        useAuthStore.getState().sessionVersion !==
        sessionVersion
      ) {
        return
      }

      queryClient.setQueryData(
        keys.settings.all,
        updatedSettings
      )
    },
  })
}