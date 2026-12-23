import Button from '@mui/material/Button'
import { Link as RouterLink } from 'react-router'
import type { Order } from '../../api/types'
import { proposalPath } from '../../lib/paths'
import { RecordHeading } from '../accounts/RecordHeading'

/** Which of the account's orders this is, and the way to its proposal. */
export function OrderHeading({
  order,
}: {
  order: Pick<Order, 'accountNumber' | 'proposalNumber' | 'orderStatus'>
}) {
  return (
    <RecordHeading
      title={`Order ${order.proposalNumber}`}
      status={order.orderStatus}
      actions={
        <Button variant="outlined" component={RouterLink} to={proposalPath(order)}>
          View Proposal
        </Button>
      }
    />
  )
}
