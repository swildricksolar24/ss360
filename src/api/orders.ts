import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost } from './client'
import type {
  DrmDashboard,
  NewOrderFix,
  NewOrderStop,
  OfficeDashboard,
  Order,
  OrderDetail,
  OrderReview,
  Processor,
} from './types'

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: () => apiGet<Order[]>('/orders'),
  })
}

/** The office's dashboard: every order, and the proposals still to accept by hand. */
export function useOfficeDashboard() {
  return useQuery({
    queryKey: ['dashboard', 'office'],
    queryFn: () => apiGet<OfficeDashboard>('/office-dashboard'),
  })
}

/** The DRM's dashboard: their own dealers' orders, proposals to accept and recent commissions. */
export function useDrmDashboard() {
  return useQuery({
    queryKey: ['dashboard', 'drm'],
    queryFn: () => apiGet<DrmDashboard>('/drm-dashboard'),
  })
}

/** One submitted order: how far along it is, and its commission. */
export function useOrder(proposalNumber: string) {
  return useQuery({
    queryKey: ['orders', proposalNumber],
    queryFn: () => apiGet<OrderDetail>(`/orders/${proposalNumber}`),
  })
}

/** Everyone who has had the order, oldest first. Without a number it asks for nothing. */
export function useOrderAssignments(proposalNumber?: string) {
  return useQuery({
    queryKey: ['orders', proposalNumber],
    enabled: proposalNumber !== undefined,
    queryFn: () => apiGet<OrderDetail>(`/orders/${proposalNumber}`),
    select: (order) => order.assignments,
  })
}

/** The office people orders can be assigned to. */
export function useProcessors(enabled = true) {
  return useQuery({
    queryKey: ['processors'],
    enabled,
    queryFn: () => apiGet<Processor[]>('/processors'),
  })
}

/** What the office can do with submitted orders. Each one finishes once the page shows the change. */
export function useOfficeActions() {
  const queryClient = useQueryClient()
  const { mutateAsync } = useMutation({
    mutationFn: ({ path, body }: { path: string; body: unknown }) => apiPost(`/orders/${path}`, body),
    onSuccess: () => {
      for (const key of ['proposals', 'accounts', 'sales', 'dashboard'])
        void queryClient.invalidateQueries({ queryKey: [key] })
      return queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
  const act = (path: string, body: unknown) => mutateAsync({ path, body })
  return {
    /** To one of the processors, or without an id to whoever is signed in. */
    assign: (proposalNumbers: string[], processorId?: string) =>
      act('assign', { proposalNumbers, processorId }),
    cancel: (proposalNumbers: string[], stop: NewOrderStop) => act('cancel', { proposalNumbers, ...stop }),
    hold: (proposalNumbers: string[], stop: NewOrderStop) => act('hold', { proposalNumbers, ...stop }),
    unhold: (proposalNumbers: string[]) => act('unhold', { proposalNumbers }),
    saveReview: (proposalNumber: string, review: OrderReview) => act(`${proposalNumber}/checklist`, review),
    /** Back to the dealer, with what they have to fix. Saves the checklist too. */
    sendBack: (proposalNumber: string, review: OrderReview, fixes: NewOrderFix[]) =>
      act(`${proposalNumber}/send-back`, { review, fixes }),
  }
}
