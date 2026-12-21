import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { Order } from './types'

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: () => apiGet<Order[]>('/orders'),
  })
}
