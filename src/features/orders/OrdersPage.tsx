import { useOrders } from '../../api/orders'
import { QueryState } from '../../components/data'
import { OrdersView } from './OrdersView'

export function OrdersPage() {
  return (
    <QueryState query={useOrders()} label="orders">
      {(orders) => <OrdersView orders={orders} />}
    </QueryState>
  )
}
