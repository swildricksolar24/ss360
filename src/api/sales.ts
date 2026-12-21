import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { SalesData } from './types'

export function useSales() {
  return useQuery({
    queryKey: ['sales'],
    queryFn: () => apiGet<SalesData>('/sales'),
  })
}
