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
  cancel: (orders: Order[]) => void
  hold: (orders: Order[]) => void
  unhold: (orders: Order[]) => void
  proposalHistory: (record: HistoryOf) => void
}

type Open =
  | { what: 'assign' | 'unhold'; orders: Order[] }
  | { what: 'cancel' | 'hold'; orders: Order[] }
  | { what: 'history'; record: HistoryOf }

/**
 * What the office does with orders, from any page that lists or shows them. Render `windows` on the page.
 * `onChanged` runs with the orders that were changed, e.g. to untick their rows.
 */
export function useOrderOffice(onChanged?: (proposalNumbers: string[]) => void): {
  office: OrderOffice
  windows: ReactNode
} {
  const [open, setOpen] = useState<Open | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const actions = useOfficeActions()
  const processors = useProcessors(open?.what === 'assign')
  const close = () => setOpen(null)
  const orders = open && 'orders' in open ? open.orders : []
  const numbers = orders.map((o) => o.proposalNumber)
  const many = orders.length > 1
  /** "Order canceled." or "3 orders canceled." */
  const finish = async (action: Promise<unknown>, what: string) => {
    await action
    setDone(`${many ? `${orders.length} orders` : 'Order'} ${what}.`)
    onChanged?.(numbers)
  }

  const windows = (
    <>
      {open?.what === 'assign' && (
        <AssignOrder
          orders={orders}
          processors={processors}
          onAssign={(processor) =>
            finish(actions.assign(numbers, processor?.id), `assigned to ${processor?.name ?? 'you'}`)
          }
          onClose={close}
        />
      )}
      {(open?.what === 'cancel' || open?.what === 'hold') && (
        <StopOrderDialog
          kind={open.what}
          orders={orders}
          onConfirm={(stop) =>
            finish(actions[open.what](numbers, stop), open.what === 'cancel' ? 'canceled' : 'placed on hold')
          }
          onClose={close}
        />
      )}
      {open?.what === 'unhold' && (
        <ConfirmDialog
          title={many ? `Take ${orders.length} orders off hold?` : 'Take this order off hold?'}
          confirmLabel="Remove Hold"
          failedMessage={`Couldn't take the order${many ? 's' : ''} off hold. Check your connection and try again.`}
          onConfirm={() => finish(actions.unhold(numbers), 'taken off hold')}
          onClose={close}
        >
          <Typography>
            {many
              ? `Orders ${numbers.join(', ')} go back to where they were, and can be changed again.`
              : `Order ${numbers[0]} goes back to where it was, and can be changed again.`}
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
      cancel: (orders) => setOpen({ what: 'cancel', orders }),
      hold: (orders) => setOpen({ what: 'hold', orders }),
      unhold: (orders) => setOpen({ what: 'unhold', orders }),
      proposalHistory: (record) => setOpen({ what: 'history', record }),
    },
  }
}
