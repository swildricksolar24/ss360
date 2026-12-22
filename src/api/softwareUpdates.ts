import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { SoftwareUpdate } from './types'

/** Release notes, newest first. */
export function useSoftwareUpdates() {
  return useQuery({
    queryKey: ['software-updates'],
    queryFn: () => apiGet<SoftwareUpdate[]>('/software-updates'),
  })
}
