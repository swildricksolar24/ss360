import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { useOfficeActions, useProcessors } from '../../api/orders'
import type { Order } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import { AssignOrder } from './AssignOrder'
import { ProposalHistory, type HistoryOf } from './ProposalHistory'
import { StopOrderDialog } from './StopOrderDialog'

/** Opens the office's windows for an order. */
export interface OrderOffice {
  assign: (orders: Order[]) => void
  cancel: (order: Order) => void
  hold: (order: Order) => void
  unhold: (order: Order) => void
  proposalHistory: (record: HistoryOf) => void
}

type Open =
  | { what: 'assign'; orders: Order[] }
  | { what: 'cancel' | 'hold' | 'unhold'; order: Order }
  | { what: 'history'; record: HistoryOf }

/**
 * What the office does with orders, from any page that lists or shows them. Render `windows` on the page.
 * `onAssigned` runs after assigning, e.g. to untick the rows.
 */
export function useOrderOffice(onAssigned?: () => void): { office: OrderOffice; windows: ReactNode } {
  const [open, setOpen] = useState<Open | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const actions = useOfficeActions()
  const processors = useProcessors(open?.what === 'assign')
  const close = () => setOpen(null)
  const finish = async (action: Promise<unknown>, message: string) => {
    await action
    setDone(message)
  }

  const windows = (
    <>
      {open?.what === 'assign' && (
        <AssignOrder
          orders={open.orders}
          processors={processors}
          onAssign={async (processor) => {
            const count = open.orders.length
            await finish(
              actions.assign(
                open.orders.map((o) => o.proposalNumber),
                processor?.id,
              ),
              `${count > 1 ? `${count} orders` : 'Order'} assigned to ${processor?.name ?? 'you'}.`,
            )
            onAssigned?.()
          }}
          onClose={close}
        />
      )}
      {(open?.what === 'cancel' || open?.what === 'hold') && (
        <StopOrderDialog
          kind={open.what}
          order={open.order}
          onConfirm={(stop) =>
            finish(
              actions[open.what](open.order.proposalNumber, stop),
              open.what === 'cancel' ? 'Order canceled.' : 'Order placed on hold.',
            )
          }
          onClose={close}
        />
      )}
      {open?.what === 'unhold' && (
        <ConfirmDialog
          title="Take this order off hold?"
          confirmLabel="Remove Hold"
          failedMessage="Couldn't take the order off hold. Check your connection and try again."
          onConfirm={() => finish(actions.unhold(open.order.proposalNumber), 'Order taken off hold.')}
          onClose={close}
        >
          <Typography>
            Order {open.order.proposalNumber} goes back to where it was, and can be changed again.
          </Typography>
        </ConfirmDialog>
      )}
      {open?.what === 'history' && <ProposalHistory record={open.record} onClose={close} />}
      <Snackbar
        open={done !== null}
        autoHideDuration={4000}
        onClose={() => setDone(null)}
        message={done}
        // Above the order's footer.
        sx={{ mb: 8 }}
      />
    </>
  )

  return {
    windows,
    office: {
      assign: (orders) => setOpen({ what: 'assign', orders }),
      cancel: (order) => setOpen({ what: 'cancel', order }),
      hold: (order) => setOpen({ what: 'hold', order }),
      unhold: (order) => setOpen({ what: 'unhold', order }),
      proposalHistory: (record) => setOpen({ what: 'history', record }),
    },
  }
}
