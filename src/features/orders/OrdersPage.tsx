import { useState } from 'react'
import { useOrders } from '../../api/orders'
import { QueryState } from '../../components/data'
import { useRole } from '../auth/signedInUser'
import { useProposalOffice } from '../proposals/useProposalOffice'
import { OrdersView } from './OrdersView'
import { ProcessorOrdersView } from './ProcessorOrdersView'
import { useOrderOffice } from './useOrderOffice'

export function OrdersPage() {
  const role = useRole()
  return role === 'Dealer' ? <DealerOrders /> : role === 'DRM' ? <DrmOrders /> : <OfficeOrders />
}

function DealerOrders() {
  return (
    <QueryState query={useOrders()} label="orders">
      {(orders) => <OrdersView orders={orders} />}
    </QueryState>
  )
}

function DrmOrders() {
  const { office, windows } = useOrderOffice()
  const { proposalOffice, windows: proposalWindows } = useProposalOffice()
  return (
    <>
      <QueryState query={useOrders()} label="orders">
        {(orders) => <OrdersView orders={orders} drm={{ office, proposalOffice }} />}
      </QueryState>
      {windows}
      {proposalWindows}
    </>
  )
}

const nothing: ReadonlySet<string> = new Set()

function OfficeOrders() {
  const [selected, setSelected] = useState(nothing)
  const { office, windows } = useOrderOffice((changed) =>
    setSelected((ticked) => new Set([...ticked].filter((number) => !changed.includes(number)))),
  )
  const { proposalOffice, windows: proposalWindows } = useProposalOffice()
  return (
    <>
      <QueryState query={useOrders()} label="orders">
        {(orders) => (
          <ProcessorOrdersView
            orders={orders}
            office={office}
            proposalOffice={proposalOffice}
            selected={selected}
            onSelectedChange={setSelected}
          />
        )}
      </QueryState>
      {windows}
      {proposalWindows}
    </>
  )
}
