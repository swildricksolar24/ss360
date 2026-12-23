import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { Order, OrderDetail } from './types'

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: () => apiGet<Order[]>('/orders'),
  })
}

/** One submitted order: how far along it is, and its commission. */
export function useOrder(proposalNumber: string) {
  return useQuery({
    queryKey: ['orders', proposalNumber],
    queryFn: () => apiGet<OrderDetail>(`/orders/${proposalNumber}`),
  })
}
