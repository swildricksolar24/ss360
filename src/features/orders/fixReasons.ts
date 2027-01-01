import type { NewOrderFix, OrderFix, OrderReview } from '../../api/types'
import { asked, picked, reviewParts, withAnswer } from './orderReview'

/** What the dealer can do about a fix right from the list. */
export type FixAction = 'bill' | 'files' | 'agreement' | 'utilityPacket'

export interface FixReason {
  id: string
  /** Written as the dealer's to-do, since that is where it ends up. */
  label: string
  action?: FixAction
  /** The checklist's questions (see orderReview.ts) that come down to this when the answer is "No". */
  questions?: string[]
  /** Says nothing without a note. */
  needsNote?: boolean
}

export interface FixGroup {
  title: string
  financedOnly?: boolean
  reasons: FixReason[]
}

/** The usual reasons an order can't be approved yet, for the office to pick from. */
const allGroups: FixGroup[] = [
  {
    title: 'Utility Bill',
    reasons: [
      { id: 'bill', label: 'Add a utility bill', action: 'bill', questions: ['billProvided'] },
      {
        id: 'billAccount',
        label: 'Add a utility bill that shows the entire account number',
        action: 'bill',
        questions: ['billAccount'],
      },
      {
        id: 'billAddress',
        label: 'Add a utility bill that matches the site address',
        action: 'bill',
        questions: ['billAddress'],
      },
      { id: 'billName', label: 'Add a utility bill with the name on the utility packet', action: 'bill' },
      { id: 'billPages', label: 'Add every page of the utility bill', action: 'bill' },
    ],
  },
  {
    title: 'Documents',
    reasons: [
      {
        id: 'packet',
        label: 'Get the utility packet signed by the utility account holder',
        action: 'utilityPacket',
        questions: ['packetSigned'],
      },
      {
        id: 'agreement',
        label: 'Get the installation agreement signed by the correct person',
        action: 'agreement',
        questions: ['agreementSigned', 'parcelTrustee', 'parcelMember', 'financeTrustee', 'financeMember'],
      },
      {
        id: 'changeOrder',
        label: 'Get the change order signed',
        action: 'files',
        questions: ['changeSigned'],
      },
    ],
  },
  {
    title: 'Property',
    reasons: [
      {
        id: 'deed',
        label: 'Add a copy of the deed',
        action: 'files',
        questions: ['parcelDeed', 'financeDeed'],
      },
      {
        id: 'articles',
        label: 'Add the Articles of Organization',
        action: 'files',
        questions: ['parcelArticles', 'financeArticles'],
      },
      {
        id: 'owner',
        label: 'Add proof of who owns the property',
        action: 'files',
        questions: ['parcelOwner', 'financeOwner'],
      },
    ],
  },
  {
    title: 'Financing',
    financedOnly: true,
    reasons: [
      {
        id: 'loanName',
        label: 'Match the name on the loan to the installation agreement',
        questions: ['financeNameAgreement'],
      },
      {
        id: 'loanApproved',
        label: 'Get the customer approved by the financing company',
        questions: ['financeConditional'],
      },
      {
        id: 'loanConditions',
        label: "Meet the financing company's conditions",
        action: 'files',
        questions: ['requirementMet'],
      },
    ],
  },
  {
    title: 'Site',
    reasons: [
      { id: 'photos', label: 'Add more photos of the site', action: 'files' },
      { id: 'site', label: 'Resolve what the site survey found', questions: ['siteSuitable'] },
    ],
  },
  { title: 'Other', reasons: [{ id: 'other', label: 'Something else', needsNote: true }] },
]
export const allReasons = allGroups.flatMap((g) => g.reasons)

export const fixGroups = (financed: boolean) => allGroups.filter((g) => financed || !g.financedOnly)
export const reasonOf = (id: string) => allReasons.find((r) => r.id === id)

/** What to do, and the office's note on it. "Something else" is all note. */
export function fixText({ reason, note }: NewOrderFix): { title: string; note?: string } {
  const known = reasonOf(reason)
  return !known || known.needsNote ? { title: note } : { title: known.label, note: note || undefined }
}

export const openFixes = (fixes: readonly OrderFix[]) => fixes.filter((f) => !f.done)
export const fixCount = (fixes: readonly OrderFix[]) =>
  `${fixes.length - openFixes(fixes).length} of ${fixes.length} done`

/** What a "No" to this question asks of the dealer. */
export const reasonFor = (question: string) => allReasons.find((r) => r.questions?.includes(question))

/** What the checklist already found, ready to send. A group's notes go with the first reason in it. */
export function suggestedFixes(review: OrderReview, financed: boolean): NewOrderFix[] {
  const { answers, notes } = review
  const found = reviewParts(financed)
    .flatMap((p) => p.groups)
    .flatMap((group) => {
      const questions = asked(group.questions, answers)
      // A note an "N/A" asked for explains that answer, not what is wrong.
      let note = questions.some((q) => picked(q, answers)?.needsNote) ? '' : (notes[group.id] ?? '')
      return questions.flatMap((question) => {
        const reason = answers[question.id] === 'No' && reasonFor(question.id)
        if (!reason) return []
        const own = picked(question, answers)?.noteBox
        const fix = { reason: reason.id, note: ((own && notes[own.id]) || note).trim() }
        note = ''
        return [fix]
      })
    })
  return found.filter((fix, i) => found.findIndex((f) => f.reason === fix.reason) === i)
}

/** Whether these can go to the dealer: at least one, and a note wherever nothing else says what to do. */
export const canSendBack = (fixes: readonly NewOrderFix[]) =>
  fixes.length > 0 &&
  fixes.every((f) => reasonOf(f.reason) && (!reasonOf(f.reason)!.needsNote || f.note.trim()))

/** The review with the decision to send the order back to the dealer. */
export const sentBack = (review: OrderReview) =>
  withAnswer(withAnswer(review, 'orderApproved', 'No'), 'needsRep', 'Yes')

/**
 * The review once the dealer has sent the order in again. What they fixed has to be looked at again, so
 * those questions are open, and the notes about them are gone.
 */
export function readyToCheckAgain(review: OrderReview, fixes: readonly OrderFix[]): OrderReview {
  const done = fixes.filter((f) => f.done)
  const questions = new Set(done.flatMap((f) => reasonOf(f.reason)?.questions ?? []))
  const again = reviewParts(true)
    .flatMap((p) => p.groups)
    .flatMap((g) => g.questions)
    .filter((top) =>
      asked([top], review.answers).some((q) => questions.has(q.id) && review.answers[q.id] === 'No'),
    )
    .reduce((next, { id }) => withAnswer(next, id, undefined), review)
  return {
    ...again,
    notes: Object.fromEntries(
      Object.entries(again.notes).filter(([, note]) => !done.some((f) => f.note && f.note === note)),
    ),
  }
}
