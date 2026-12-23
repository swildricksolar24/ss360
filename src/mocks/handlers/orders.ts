import { http, HttpResponse } from 'msw'
import type {
  CommissionPayment,
  DrmDashboard,
  NewOrderStop,
  OfficeDashboard,
  Order,
  OrderReview,
} from '../../api/types'
import { processesOrders } from '../../features/auth/sampleAccounts'
import { signedInUser } from '../../features/auth/signedInUser'
import {
  canAssign,
  canCancel,
  canHold,
  canReview,
  isSubmitted,
  statusAfter,
} from '../../features/orders/officeRules'
import { missingNotes, openFollowUps } from '../../features/orders/orderReview'
import { dealershipOf, isMine } from '../data/dealerships'
import { isFinanced, keepWork, workOf, type OrderWork } from '../data/orderWork'
import { every } from '../data/everyDealer'
import { processors } from '../data/processors'
import { today } from '../data/today'
import { currentOrders, currentProposals, findOrder, findProposal, keepProposal } from '../data/proposalStore'
import { addActivity, author, findAccount } from './dealer'

const now = () => new Date().toISOString()
const answer = (status: number) => new HttpResponse(null, { status })
const forOffice = () => processesOrders(signedInUser().role)

interface Change {
  work: Partial<OrderWork>
  status: Order['orderStatus']
  /** For the order's history and the account's activity. */
  activity: string
}

/** Keeps a change to an order, for both the office and the dealer. */
function keep(order: Order, { work, status, activity }: Change) {
  const { proposalNumber, accountNumber } = order
  const before = workOf(order)
  const event = { activity, on: now(), by: author() }
  keepWork(proposalNumber, { ...before, ...work, history: [...before.history, event] })
  const record = findProposal(proposalNumber)!
  keepProposal({
    ...record,
    proposal: { ...record.proposal, orderStatus: status, lastModified: now() },
  })
  addActivity(
    findAccount(accountNumber)!,
    `Proposal ${proposalNumber}: ${activity[0].toLowerCase()}${activity.slice(1)}`,
  )
}

/** One thing the office does with an order. Answers 409 when its status doesn't allow it. */
const action = <T>(
  path: string,
  allowed: (status: Order['orderStatus']) => boolean,
  change: (order: Order, work: OrderWork, sent: T) => Change | undefined,
) =>
  http.post(`/api/orders/:proposalNumber/${path}`, async ({ params, request }) => {
    if (!forOffice()) return answer(403)
    const order = findOrder(params.proposalNumber)
    if (!order) return answer(404)
    if (!allowed(order.orderStatus)) return answer(409)
    const changed = change(order, workOf(order), (await request.json()) as T)
    if (!changed) return answer(409)
    keep(order, changed)
    return answer(204)
  })

/** " (Dealer and DRM notified)", when anyone is. */
const told = ({ notify }: NewOrderStop) =>
  notify.length ? ` (${notify.join(', ').replace(/, ([^,]*)$/, ' and $1')} notified)` : ''
const stop = ({ reason }: NewOrderStop) => ({ by: author(), on: now(), reason: reason.trim() })

const statusEvents: Partial<Record<Order['orderStatus'], string>> = {
  Approved: 'Order approved',
  'Attention Required': 'Order marked Attention Required',
  Rejected: 'Order rejected',
}

/** Shared with the customer, and still to be accepted by hand. */
const toAccept = () =>
  currentProposals()
    .filter((p) => p.status === 'Sent')
    .map(({ proposalNumber, accountNumber, accountRep, name, type }) => ({
      proposalNumber,
      accountNumber,
      accountRep,
      name,
      type,
      dealer: dealershipOf(accountNumber).company,
      planName: findProposal(proposalNumber)!.plans.find((p) => p.status === 'Sent')?.name ?? '',
    }))

/** Commissions paid in the last 15 days. */
const recentPayments = (): CommissionPayment[] =>
  every.entries
    .filter(
      (e) =>
        e.amount < 0 &&
        isMine(e.accountNumber) &&
        today.getTime() - new Date(e.postedOn).getTime() <= 15 * 86_400_000,
    )
    .map(({ id, proposalNumber, accountNumber, agreementNumber, name, amount, description, postedOn }) => ({
      id,
      proposalNumber,
      accountNumber,
      agreementNumber,
      name,
      dealer: dealershipOf(accountNumber).company,
      accountRep: findAccount(accountNumber)?.accountRep ?? '',
      type: 'Payment',
      amount: -amount,
      category: 'Commission',
      appliedTo: description.includes('2') ? 'M2' : 'M1',
      enteredOn: postedOn,
    }))

/** The office's side of an order (see useOfficeActions). Changes last until the page reloads. */
export const orderHandlers = [
  http.get('/api/office-dashboard', () => {
    if (!forOffice()) return answer(403)
    const dashboard: OfficeDashboard = {
      orders: currentOrders(),
      toAccept: toAccept(),
    }
    return HttpResponse.json(dashboard)
  }),
  http.get('/api/drm-dashboard', () => {
    if (signedInUser().role !== 'DRM') return answer(403)
    const dashboard: DrmDashboard = {
      orders: currentOrders(),
      toAccept: toAccept(),
      payments: recentPayments(),
    }
    return HttpResponse.json(dashboard)
  }),
  http.get('/api/processors', () => (forOffice() ? HttpResponse.json(processors) : answer(403))),
  http.post('/api/orders/assign', async ({ request }) => {
    if (!forOffice()) return answer(403)
    const sent = (await request.json()) as { proposalNumbers: string[]; processorId?: string }
    const to = sent.processorId ? processors.find((p) => p.id === sent.processorId)?.name : author()
    const orders = sent.proposalNumbers.map(findOrder)
    if (!to || orders.some((o) => !o)) return answer(404)
    if (orders.some((o) => !canAssign(o!.orderStatus))) return answer(409)
    for (const order of orders as Order[]) {
      const { assignments, review } = workOf(order)
      keep(order, {
        work: { assignments: [...assignments, { to, on: now(), by: author() }] },
        // Only a review that hasn't started can move on by being assigned.
        status:
          order.orderStatus === 'Pending Review'
            ? statusAfter(order.orderStatus, review, true)
            : order.orderStatus,
        activity: `Order assigned to ${to}`,
      })
    }
    return answer(204)
  }),
  action<NewOrderStop>('cancel', canCancel, (_, _work, sent) => ({
    work: { stop: stop(sent) },
    status: 'Canceled',
    activity: `Order canceled${told(sent)}`,
  })),
  action<NewOrderStop>('hold', canHold, (order, _work, sent) => ({
    work: { stop: stop(sent), before: order.orderStatus },
    status: 'Hold',
    activity: `Order placed on hold${told(sent)}`,
  })),
  action(
    'unhold',
    (status) => status === 'Hold',
    (_, { before }) => ({
      work: { stop: null, before: undefined },
      status: before ?? 'Under Review',
      activity: 'Order taken off hold',
    }),
  ),
  action<OrderReview>(
    'checklist',
    (s) => isSubmitted(s) && canReview(s),
    (order, { assignments }, review) => {
      const financed = isFinanced(order)
      if (missingNotes(review, financed).length || openFollowUps(review, financed).length) return undefined
      const status = statusAfter(order.orderStatus, review, assignments.length > 0)
      return {
        work: { review },
        status,
        activity: (status !== order.orderStatus && statusEvents[status]) || 'Processing checklist saved',
      }
    },
  ),
]
