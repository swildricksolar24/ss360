import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { Resource } from './types'

export function useResources() {
  return useQuery({
    queryKey: ['resources'],
    queryFn: () => apiGet<Resource[]>('/resources'),
  })
}
