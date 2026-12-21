import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { PortalUser } from './types'

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: () => apiGet<PortalUser[]>('/users'),
  })
}
