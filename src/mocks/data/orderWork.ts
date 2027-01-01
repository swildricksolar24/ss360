import type { Order, OrderAssignment, OrderEvent, OrderFix, OrderReview, OrderStop } from '../../api/types'
import { suggestedFixes } from '../../features/orders/fixReasons'
import { noAnswers } from '../../features/orders/orderReview'
import { processors } from './processors'
import { today } from './today'

/** What the office has done with an order. */
export interface OrderWork {
  /** Newest last. */
  assignments: OrderAssignment[]
  review: OrderReview
  /** What it was last sent back to the dealer for. */
  fixes: OrderFix[]
  /** Why it is on hold or canceled, while it is. */
  stop: OrderStop | null
  history: OrderEvent[]
  /** What it goes back to when it comes off hold. */
  before?: Order['orderStatus']
}

type Basics = Pick<
  Order,
  'proposalNumber' | 'accountRep' | 'planName' | 'submittedOn' | 'orderStatus' | 'agreement' | 'utilityPacket'
>

/** Paid outright, so there is no lender to check. */
export const isFinanced = ({ planName }: Pick<Order, 'planName'>) => !planName.startsWith('Purchase')

const digitsOf = ({ proposalNumber }: Basics) =>
  [...proposalNumber].reduce((sum, c) => sum + (Number(c) || 0), 0)

/** How far the office is with checking the order, made up to fit its status. */
function sampleReview(order: Basics): OrderReview {
  const loan = isFinanced(order)
  const signed = (document: 'agreement' | 'utilityPacket') => (order[document] === 'Signed' ? 'Yes' : 'No')
  const validation = {
    billProvided: 'Yes',
    billAccount: 'Yes',
    billAddress: 'Yes',
    parcelName: 'Yes',
    ...(loan && { financeNameAgreement: 'Yes', financeNameParcel: 'Yes', financeApproved: 'Yes' }),
  }
  const documents = {
    packetSigned: signed('utilityPacket'),
    agreementSigned: signed('agreement'),
    ...(loan && { requirementMet: 'N/A' }),
  }
  const conditional: OrderReview['notes'] = loan ? { documents: 'Approved without conditions.' } : {}
  switch (order.orderStatus) {
    case 'Approved':
      return {
        answers: {
          ...validation,
          ...documents,
          siteSuitable: 'Yes',
          changeOrder: 'No',
          orderApproved: 'Yes',
        },
        notes: conditional,
      }
    case 'Attention Required':
      return {
        answers: {
          ...validation,
          billAddress: 'No',
          ...documents,
          packetSigned: 'No',
          orderApproved: 'No',
          needsRep: 'Yes',
        },
        notes: {
          ...conditional,
          utilityBill: 'The last page of the bill is missing. Please add the whole bill.',
        },
      }
    case 'Rejected':
      return {
        answers: {
          ...validation,
          ...documents,
          siteSuitable: 'No',
          changeOrder: 'No',
          orderApproved: 'No',
          needsRep: 'No',
        },
        notes: { ...conditional, survey: 'The roof needs to be replaced before panels can go on.' },
      }
    case 'Under Review':
    case 'Hold':
    case 'Canceled':
      return {
        answers: { billProvided: 'Yes', billAccount: 'Yes', billAddress: 'Yes', parcelName: 'Yes' },
        notes: {},
      }
    default:
      return noAnswers
  }
}

const statusEvents: Partial<Record<Order['orderStatus'], string>> = {
  Approved: 'Order approved',
  'Attention Required': 'Order sent back to the dealer',
  Rejected: 'Order rejected',
  Hold: 'Order placed on hold',
  Canceled: 'Order canceled',
}

/** The office's side of a sample order. Worked out from its number, so it is the same every time. */
export function sampleWork(order: Basics): OrderWork {
  const { orderStatus, submittedOn } = order
  if (!submittedOn) return { assignments: [], review: noAnswers, fixes: [], stop: null, history: [] }
  const digits = digitsOf(order)
  const [admin] = processors
  const after = (hours: number) =>
    new Date(Math.min(Date.parse(submittedOn) + hours * 3_600_000, today.getTime())).toISOString()
  const processor = processors[digits % processors.length].name
  const waiting = orderStatus === 'Pending Review' && digits % 4 === 3
  const assignments: OrderAssignment[] = waiting ? [] : [{ to: processor, on: after(20), by: admin.name }]
  // Some were handed over once.
  if (!waiting && digits % 3 === 0)
    assignments.unshift({
      to: processors[(digits + 2) % processors.length].name,
      on: after(4),
      by: admin.name,
    })
  const stopped = orderStatus === 'Hold' || orderStatus === 'Canceled'
  const change = statusEvents[orderStatus]
  const review = sampleReview(order)
  return {
    assignments,
    review,
    fixes:
      orderStatus === 'Attention Required'
        ? suggestedFixes(review, isFinanced(order)).map((fix) => ({
            ...fix,
            id: `${order.proposalNumber}-${fix.reason}`,
            by: processor,
            on: after(44),
            done: null,
          }))
        : [],
    stop: stopped
      ? {
          by: processor,
          on: after(44),
          reason:
            orderStatus === 'Hold'
              ? 'The homeowner is away until January.'
              : 'The homeowner decided not to go ahead.',
        }
      : null,
    ...(orderStatus === 'Hold' && { before: 'Under Review' as const }),
    history: [
      { activity: 'Order submitted', on: submittedOn, by: order.accountRep },
      ...assignments.map(({ to, on, by }) => ({ activity: `Order assigned to ${to}`, on, by })),
      ...(change ? [{ activity: change, on: after(44), by: processor }] : []),
    ],
  }
}

/** Orders the office has worked on since the page loaded, by number. */
const changed = new Map<string, OrderWork>()

export const resetWork = () => changed.clear()
export const workOf = (order: Basics): OrderWork => changed.get(order.proposalNumber) ?? sampleWork(order)
export const keepWork = (proposalNumber: string, work: OrderWork) => void changed.set(proposalNumber, work)
