import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { DesignRequest } from './types'

export const designRequestKeys = { all: ['design-requests'] as const }

export function useDesignRequests() {
  return useQuery({
    queryKey: designRequestKeys.all,
    queryFn: () => apiGet<DesignRequest[]>('/design-requests'),
  })
}
