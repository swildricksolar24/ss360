import { useOrders } from '../api/orders'
import { useDesignRequests } from '../api/requests'
import type { SectionId } from '../app/navigation'
import type { Role } from '../features/auth/sampleAccounts'

export interface MenuCount {
  count: number
  /** What the count is, for screen readers: "3 orders need attention". */
  label: string
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/**
 * Orange counts beside left-menu items, for work waiting on the signed-in person (from House Cue).
 * A dealer's and a DRM's orders wait on them when they need attention; the office's when they are
 * waiting for review. The office also sees requests nobody has started.
 */
export function useMenuCounts(role: Role): Partial<Record<SectionId, MenuCount>> {
  const office = role === 'Order Processor Admin'
  const orders = useOrders().data ?? []
  const requests = useDesignRequests(office).data ?? []

  const waiting = office ? 'Pending Review' : 'Attention Required'
  const orderCount = orders.filter((o) => o.orderStatus === waiting).length
  const newRequests = requests.filter((r) => r.status === 'New').length

  return {
    orders: {
      count: orderCount,
      label: office
        ? `${plural(orderCount, 'order', 'orders')} waiting for review`
        : `${plural(orderCount, 'order needs', 'orders need')} attention`,
    },
    ...(office && {
      requests: { count: newRequests, label: plural(newRequests, 'new request', 'new requests') },
    }),
  }
}
