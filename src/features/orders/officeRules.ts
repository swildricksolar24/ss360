import type { OrderReview, OrderStatus } from '../../api/types'
import { decision } from './orderReview'

/** What the office can do with an order, by its status. The pages and the fake API share these. */

export const isHeld = (status: OrderStatus) => status === 'Hold'
const isStopped = (status: OrderStatus) => isHeld(status) || status === 'Canceled'

/** The dealer has sent it in. */
export const isSubmitted = (status: OrderStatus) => status !== 'Pending Submission'
export const canAssign = (status: OrderStatus) => isSubmitted(status) && !isStopped(status)
export const canCancel = canAssign
export const canHold = (status: OrderStatus) => canAssign(status) && status !== 'Approved'
/** Its checklist can be filled in. */
export const canReview = canHold

/**
 * Where an order goes once it is assigned or its checklist is saved. As on live, a review starts when
 * someone has the order and at least one question is answered. Once started it doesn't go back.
 */
export function statusAfter(status: OrderStatus, review: OrderReview, assigned: boolean): OrderStatus {
  const decided = decision(review)
  if (decided) return decided
  const started = assigned && Object.keys(review.answers).length > 0
  return status === 'Pending Review' && !started ? 'Pending Review' : 'Under Review'
}
