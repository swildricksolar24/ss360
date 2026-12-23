import { useOrderAssignments } from '../../api/orders'
import { AssignOrderDialog, type AssignOrderDialogProps } from './AssignOrderDialog'

/** The assign window, with who had the order before when there is just one. */
export function AssignOrder(props: Omit<AssignOrderDialogProps, 'history'>) {
  const only = props.orders.length === 1 ? props.orders[0].proposalNumber : undefined
  const history = useOrderAssignments(only)
  return <AssignOrderDialog {...props} history={only ? history : undefined} />
}
