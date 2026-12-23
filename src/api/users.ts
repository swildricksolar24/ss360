import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiCreate, apiGet, apiPost, apiPut } from './client'
import type { NewUser, PortalUser, UserDetail, UserStatus, UserUpdate } from './types'

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: () => apiGet<PortalUser[]>('/users'),
  })
}

/** An account rep's phone number. Reps are users too. */
export function useRepPhone(name: string) {
  return useUsers().data?.find((user) => user.name === name)?.phone
}

export function useAddUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (user: NewUser) => apiCreate<PortalUser>('/users', user),
    onSuccess: (added, { newRole }) => {
      queryClient.setQueryData(['users'], (old?: PortalUser[]) => old && [...old, added])
      if (newRole) void queryClient.invalidateQueries({ queryKey: ['settings', 'roles'] })
    },
  })
}

/** One user, for Edit User. Read again each time it opens, so the form never starts from old answers. */
export function useUser(id: string | null) {
  return useQuery({
    queryKey: ['users', id],
    queryFn: () => apiGet<UserDetail>(`/users/${id}`),
    enabled: id !== null,
    gcTime: 0,
  })
}

/** Saves Edit User. Finishes once the list of users is up to date. */
export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...update }: UserUpdate & { id: string }) => apiPut(`/users/${id}`, update),
    onSuccess: (_, { newRole }) => {
      // Their name is on their accounts too.
      void queryClient.invalidateQueries({ queryKey: ['accounts'] })
      if (newRole) void queryClient.invalidateQueries({ queryKey: ['settings', 'roles'] })
      return queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

export interface UserStatusChange {
  id: string
  status: UserStatus
  /** Why, when deactivating. Optional. */
  notes?: string
}

/** Activates, deactivates, locks or unlocks a user. */
export function useSetUserStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...change }: UserStatusChange) => apiPost(`/users/${id}/status`, change),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}
