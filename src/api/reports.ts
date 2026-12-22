import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { SalesReport } from './types'

export function useSalesReport() {
  return useQuery({
    queryKey: ['reports'],
    queryFn: () => apiGet<SalesReport>('/reports/sales'),
  })
}
