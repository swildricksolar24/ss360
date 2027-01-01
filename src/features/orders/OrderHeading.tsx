import Button from '@mui/material/Button'
import { Link as RouterLink } from 'react-router'
import type { Order } from '../../api/types'
import { proposalPath } from '../../lib/paths'
import { RecordHeading } from '../accounts/RecordHeading'

/** Which of the account's orders this is, and the way to its proposal. */
export function OrderHeading({
  order,
  onCancel,
}: {
  order: Pick<Order, 'accountNumber' | 'proposalNumber' | 'orderStatus'>
  /** Left out where the proposal can't be canceled, or has its own button for it. */
  onCancel?: () => void
}) {
  return (
    <RecordHeading
      title={`Order ${order.proposalNumber}`}
      status={order.orderStatus}
      actions={
        <>
          {onCancel && (
            <Button variant="outlined" onClick={onCancel}>
              Cancel Proposal
            </Button>
          )}
          <Button variant="outlined" component={RouterLink} to={proposalPath(order)}>
            View Proposal
          </Button>
        </>
      }
    />
  )
}
