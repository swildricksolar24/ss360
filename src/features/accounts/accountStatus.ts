import type { AccountDetail, Order, Proposal } from '../../api/types'
import { formatDate } from '../../lib/format'
import { officeStops } from '../orders/officeStops'

export type StageState = 'done' | 'now' | 'need' | 'todo'

export interface Stage {
  label: string
  sub: string
  state: StageState
}

export interface NextStep {
  /** need = waiting on the dealer, wait = with someone else, done = finished. */
  tone: 'need' | 'wait' | 'done'
  kind: string
  title: string
  text: string
  /** Opens a proposal's page, or a form. */
  action?: { label: string; proposal?: Proposal; form?: string }
}

/**
 * The proposal the page is about: the one whose order needs changes, else any with an order, else
 * the newest accepted one, else the newest.
 */
export function mainProposal(detail: AccountDetail): Proposal | undefined {
  const byNumber = (n?: string) => detail.proposals.find((p) => p.proposalNumber === n)
  const ordered =
    byNumber(detail.orders.find((o) => o.orderStatus === 'Attention Required')?.proposalNumber) ??
    byNumber(detail.orders[0]?.proposalNumber)
  if (ordered) return ordered
  const rank = (p: Proposal) => (p.status === 'Accepted' ? 2 : p.status === 'Canceled' ? 0 : 1)
  return [...detail.proposals].sort(
    (a, b) => rank(b) - rank(a) || b.lastModified.localeCompare(a.lastModified),
  )[0]
}

const orderFor = (detail: AccountDetail, p?: Proposal): Order | undefined =>
  p && detail.orders.find((o) => o.proposalNumber === p.proposalNumber)

const missingDocs = (p: Proposal) =>
  [
    p.agreement === 'Not Sent' && 'installation agreement',
    p.utilityPacket === 'Not Sent' && 'utility packet',
  ].filter((x): x is string => Boolean(x))

/** Round 12's progress bar: seven steps from account to approved order. */
export function accountStages(detail: AccountDetail): Stage[] {
  const p = mainProposal(detail)
  const order = orderFor(detail, p)
  const accepted = Boolean(p?.acceptedOn)
  const signed = p?.agreement === 'Signed' && p.utilityPacket === 'Signed'
  const status = order?.orderStatus
  const stopped = status && officeStops[status]

  return [
    { label: 'Account', sub: detail.account.source, state: 'done' },
    p
      ? { label: 'Proposal', sub: p.proposalName, state: 'done' }
      : { label: 'Proposal', sub: 'Not created yet', state: 'need' },
    accepted
      ? { label: 'Accepted', sub: formatDate(p!.acceptedOn), state: 'done' }
      : p?.status === 'Sent'
        ? { label: 'Accepted', sub: 'With the customer', state: 'now' }
        : { label: 'Accepted', sub: 'Not yet', state: 'todo' },
    !accepted
      ? { label: 'Documents', sub: 'After acceptance', state: 'todo' }
      : signed
        ? { label: 'Documents', sub: 'Both signed', state: 'done' }
        : missingDocs(p!).length
          ? { label: 'Documents', sub: 'Not sent', state: 'need' }
          : { label: 'Documents', sub: 'Out for signature', state: 'now' },
    order?.submittedOn
      ? { label: 'Submitted', sub: formatDate(order.submittedOn), state: 'done' }
      : signed
        ? { label: 'Submitted', sub: 'Ready to submit', state: 'need' }
        : { label: 'Submitted', sub: 'Not yet', state: 'todo' },
    status === 'Attention Required'
      ? { label: 'Office review', sub: 'Sent back to you', state: 'need' }
      : status === 'Pending Review' || status === 'Under Review'
        ? { label: 'Office review', sub: status, state: 'now' }
        : stopped
          ? { label: 'Office review', sub: stopped.short, state: 'now' }
          : status === 'Approved'
            ? { label: 'Office review', sub: 'Done', state: 'done' }
            : { label: 'Office review', sub: 'After submitting', state: 'todo' },
    status === 'Approved'
      ? { label: 'Approved', sub: 'Then install', state: 'done' }
      : { label: 'Approved', sub: 'Then install', state: 'todo' },
  ]
}

/** The one thing to know about the account right now, for the top of the page. */
export function nextStep(detail: AccountDetail): NextStep {
  const p = mainProposal(detail)
  const order = orderFor(detail, p)
  if (!detail.sites.length)
    return {
      tone: 'need',
      kind: 'Needs you',
      title: 'Add a site',
      text: 'This account has no site yet. Proposals and requests are made for a site.',
      action: { label: 'Add Site', form: 'Add Site' },
    }
  if (!p)
    return {
      tone: 'need',
      kind: 'Needs you',
      title: 'Create a proposal',
      text: `This ${detail.account.siteCount > 1 ? 'site' : 'account'} has no proposals yet.`,
      action: { label: 'Add Proposal', form: 'Add Proposal' },
    }
  if (order?.orderStatus === 'Attention Required')
    return {
      tone: 'need',
      kind: 'Needs you',
      title: 'The order needs changes',
      text: `Order ${order.proposalNumber}: documents ${order.documentStatus?.toLowerCase()}, engineering ${order.engineeringStatus?.toLowerCase()}. Fix what was flagged so the order can be approved.`,
      action: { label: 'See the order', proposal: p },
    }
  if (order?.orderStatus === 'Approved')
    return {
      tone: 'done',
      kind: 'Approved',
      title: 'The order is approved',
      text: `Order ${order.proposalNumber} is approved. Installation comes next.`,
    }
  const stop = order && officeStops[order.orderStatus]
  if (stop) return { tone: stop.tone, kind: order.orderStatus, title: stop.title, text: stop.text }
  if (order?.orderStatus === 'Pending Review' || order?.orderStatus === 'Under Review')
    return {
      tone: 'wait',
      kind: 'With the office',
      title: 'Nothing for you right now',
      text: `The office is reviewing order ${order.proposalNumber}. You will hear back here.`,
    }
  if (p.status === 'Accepted') {
    const missing = missingDocs(p)
    if (missing.length)
      return {
        tone: 'need',
        kind: 'Needs you',
        title: 'Send the documents',
        text: `Proposal ${p.proposalNumber} was accepted ${formatDate(p.acceptedOn)}. The ${missing.join(' and ')} ${
          missing.length > 1 ? 'have' : 'has'
        } not gone out.`,
        action: { label: 'See the proposal', proposal: p },
      }
    if (p.agreement === 'Signed' && p.utilityPacket === 'Signed')
      return {
        tone: 'need',
        kind: 'Ready',
        title: 'Submit the order',
        text: `Both documents for proposal ${p.proposalNumber} are signed.`,
        action: { label: 'See the order', proposal: p },
      }
    return {
      tone: 'wait',
      kind: 'With the customer',
      title: 'Waiting on signatures',
      text: `The documents for proposal ${p.proposalNumber} are out for signature.`,
    }
  }
  if (p.status === 'Sent')
    return {
      tone: 'wait',
      kind: 'With the customer',
      title: 'Waiting for the customer to accept',
      text: `Proposal ${p.proposalNumber} was sent. It can also be accepted by hand.`,
      action: { label: 'See the proposal', proposal: p },
    }
  return {
    tone: 'need',
    kind: 'Next step',
    title: 'Send the proposal',
    text: `Proposal ${p.proposalNumber} is ${p.status.toLowerCase()} and has not been sent.`,
    action: { label: 'See the proposal', proposal: p },
  }
}
