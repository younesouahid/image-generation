import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { userApi } from "../api/user-api"

import { useAuthStore } from
  "@/features/auth/store/auth-store"

import { getQueryKeys } from
  "@/shared/query/query-keys"

import type { UserUpdate } from
  "@/shared/api/api-types"

export function useProfile() {
  const user = useAuthStore(
    (state) => state.user
  )

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useQuery({
    queryKey: keys.users.profile,
    queryFn: () => userApi.getProfile(),
    enabled: Boolean(user),
    staleTime: 60_000,
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()

  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  )

  const keys = getQueryKeys(sessionVersion)

  return useMutation({
    mutationFn: (data: UserUpdate) =>
      userApi.updateProfile(data),

    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: keys.users.profile,
      })
    },

    onSuccess: (updatedUser) => {
      if (
        useAuthStore.getState().sessionVersion !==
        sessionVersion
      ) {
        return
      }

      queryClient.setQueryData(
        keys.users.profile,
        updatedUser
      )

      useAuthStore.getState().setUser(updatedUser)
    },
  })
}