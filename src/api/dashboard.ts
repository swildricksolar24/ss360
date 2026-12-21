import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { DashboardData } from './types'

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => apiGet<DashboardData>('/dashboard'),
  })
}
