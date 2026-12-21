import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { Site } from './types'

export function useSites() {
  return useQuery({
    queryKey: ['sites'],
    queryFn: () => apiGet<Site[]>('/sites'),
  })
}
