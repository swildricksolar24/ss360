import { http, HttpResponse } from 'msw'
import type {
  CommissionPayment,
  DrmDashboard,
  NewOrderFix,
  NewOrderStop,
  OfficeDashboard,
  Order,
  OrderReview,
} from '../../api/types'
import { processesOrders } from '../../features/auth/sampleAccounts'
import { signedInUser } from '../../features/auth/signedInUser'
import { countsAsPaid } from '../../features/orders/countsAsPaid'
import {
  canAssign,
  canCancel,
  canHold,
  canReview,
  isHeld,
  statusAfter,
} from '../../features/orders/officeRules'
import { canSendBack, sentBack } from '../../features/orders/fixReasons'
import { missingNotes, openFollowUps } from '../../features/orders/orderReview'
import { dealershipOf, isMine } from '../data/dealerships'
import { isKept } from '../data/deletedSites'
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

/** One thing the office does with one or several orders. All or none: 409 when a status doesn't allow it. */
const action = <T>(
  path: string,
  allowed: (status: Order['orderStatus']) => boolean,
  change: (order: Order, work: OrderWork, sent: T) => Change,
) =>
  http.post(`/api/orders/${path}`, async ({ request }) => {
    if (!forOffice()) return answer(403)
    const sent = (await request.json()) as T & { proposalNumbers: string[] }
    const orders = sent.proposalNumbers.map(findOrder)
    if (orders.some((o) => !o)) return answer(404)
    if (orders.some((o) => !allowed(o!.orderStatus))) return answer(409)
    for (const order of orders as Order[]) keep(order, change(order, workOf(order), sent))
    return answer(204)
  })

/** " (Dealer and DRM notified)", when anyone is. */
const told = ({ notify }: NewOrderStop) =>
  notify.length ? ` (${notify.join(', ').replace(/, ([^,]*)$/, ' and $1')} notified)` : ''
const stop = ({ reason }: NewOrderStop) => ({ by: author(), on: now(), reason: reason.trim() })

const statusEvents: Partial<Record<Order['orderStatus'], string>> = {
  Approved: 'Order approved',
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
        countsAsPaid(e) &&
        isMine(e.accountNumber) &&
        isKept(e) &&
        today.getTime() - new Date(e.postedOn).getTime() <= 15 * 86_400_000,
    )
    .map((e) => ({
      ...e,
      dealer: dealershipOf(e.accountNumber).company,
      accountRep: findAccount(e.accountNumber)?.accountRep ?? '',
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
  action('unhold', isHeld, (_, { before }) => ({
    work: { stop: null, before: undefined },
    status: before ?? 'Under Review',
    activity: 'Order taken off hold',
  })),
  http.post('/api/orders/:proposalNumber/checklist', async ({ params, request }) => {
    if (!forOffice()) return answer(403)
    const order = findOrder(params.proposalNumber)
    if (!order) return answer(404)
    if (!canReview(order.orderStatus)) return answer(409)
    const review = (await request.json()) as OrderReview
    const financed = isFinanced(order)
    if (missingNotes(review, financed).length || openFollowUps(review, financed).length) return answer(409)
    const status = statusAfter(order.orderStatus, review, workOf(order).assignments.length > 0)
    // The dealer has to know what to fix, so that goes through send-back.
    if (status === 'Attention Required' && order.orderStatus !== status) return answer(409)
    keep(order, {
      work: { review },
      status,
      activity: (status !== order.orderStatus && statusEvents[status]) || 'Processing checklist saved',
    })
    return answer(204)
  }),
  http.post('/api/orders/:proposalNumber/send-back', async ({ params, request }) => {
    if (!forOffice()) return answer(403)
    const order = findOrder(params.proposalNumber)
    if (!order) return answer(404)
    const sent = (await request.json()) as { review: OrderReview; fixes: NewOrderFix[] }
    const review = sentBack(sent.review)
    const financed = isFinanced(order)
    const unfinished = missingNotes(review, financed).length || openFollowUps(review, financed).length
    if (!canReview(order.orderStatus) || unfinished || !canSendBack(sent.fixes)) return answer(409)
    const again = order.orderStatus === 'Attention Required'
    const fixes = sent.fixes.map(({ reason, note: typed }) => {
      const note = typed.trim()
      // One that was asked for before and is still waiting stays as it was.
      const before = order.fixes.find((f) => f.reason === reason && f.note === note && (again || !f.done))
      return before ?? { id: crypto.randomUUID(), reason, note, by: author(), on: now(), done: null }
    })
    keep(order, {
      work: { review, fixes },
      status: 'Attention Required',
      activity: `Order sent back to the dealer with ${fixes.length === 1 ? '1 thing' : `${fixes.length} things`} to fix`,
    })
    return answer(204)
  }),
]
