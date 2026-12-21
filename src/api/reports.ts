import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { SalesReportRow } from './types'

export function useSalesReport() {
  return useQuery({
    queryKey: ['reports'],
    queryFn: () => apiGet<SalesReportRow[]>('/reports/sales'),
  })
}
