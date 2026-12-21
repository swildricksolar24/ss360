import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { Proposal } from './types'

export function useProposals() {
  return useQuery({
    queryKey: ['proposals'],
    queryFn: () => apiGet<Proposal[]>('/proposals'),
  })
}
