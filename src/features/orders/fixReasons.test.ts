import { describe, expect, it } from 'vitest'
import type { OrderFix, OrderReview } from '../../api/types'
import { allReasons, canSendBack, fixText, readyToCheckAgain, reasonFor, suggestedFixes } from './fixReasons'
import { asked, missingNotes, openFollowUps, reviewParts, type ReviewQuestion } from './orderReview'

/** Every question there is, whatever the answers. */
const every = (questions: ReviewQuestion[]): ReviewQuestion[] =>
  questions.flatMap((q) => [q, ...every(q.options.flatMap((o) => o.then ?? []))])
const questions = every(reviewParts(true).flatMap((p) => p.groups.flatMap((g) => g.questions)))

const review = (answers: OrderReview['answers'], notes: OrderReview['notes'] = {}) => ({ answers, notes })
const fix = (reason: string, done: boolean, note = ''): OrderFix => ({
  id: reason,
  reason,
  note,
  by: 'Olive Porter',
  on: '2026-12-08T17:00:00.000Z',
  done: done ? { by: 'Dana Dealer', on: '2026-12-09T17:00:00.000Z' } : null,
})

describe('the reasons to send an order back', () => {
  it('cover every "No" that rejects something, each with one reason', () => {
    const ids = allReasons.flatMap((r) => r.questions ?? [])
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids)
      expect(
        questions.some((q) => q.id === id),
        id,
      ).toBe(true)
    for (const { id, options } of questions)
      if (id !== 'needsRep' && options.some((o) => o.value === 'No' && o.result === 'Reject'))
        expect(reasonFor(id), id).toBeDefined()
  })

  it('are suggested from the checklist, with its notes', () => {
    const checklist = review(
      { billProvided: 'Yes', billAccount: 'Yes', billAddress: 'No', packetSigned: 'No' },
      { utilityBill: 'The last page is missing.' },
    )
    expect(suggestedFixes(checklist, false)).toEqual([
      { reason: 'billAddress', note: 'The last page is missing.' },
      { reason: 'packet', note: '' },
    ])
  })

  it('leave out a note that explains an "N/A"', () => {
    const checklist = review(
      { packetSigned: 'No', requirementMet: 'N/A' },
      { documents: 'Approved without conditions.' },
    )
    expect(suggestedFixes(checklist, true)).toEqual([{ reason: 'packet', note: '' }])
  })

  it('ask for one thing once, and for financing only on a financed order', () => {
    const both = { value: 'Trust', deed: 'No' }
    const checklist = review({
      parcelName: 'No',
      parcelOwner: both.value,
      parcelDeed: both.deed,
      financeNameParcel: 'No',
      financeOwner: both.value,
      financeDeed: both.deed,
      financeNameAgreement: 'No',
    })
    expect(suggestedFixes(checklist, true).map((f) => f.reason)).toEqual(['deed', 'loanName'])
    expect(suggestedFixes(checklist, false).map((f) => f.reason)).toEqual(['deed'])
  })

  it('need at least one, and words for "Something else"', () => {
    expect(canSendBack([])).toBe(false)
    expect(canSendBack([{ reason: 'deed', note: '' }])).toBe(true)
    expect(canSendBack([{ reason: 'other', note: ' ' }])).toBe(false)
    expect(canSendBack([{ reason: 'made up', note: 'x' }])).toBe(false)
    expect(fixText({ reason: 'other', note: 'Call the HOA' })).toEqual({ title: 'Call the HOA' })
  })
})

describe('an order that comes back', () => {
  it('has what the dealer fixed to check again, and keeps the rest', () => {
    const checklist = review(
      {
        billProvided: 'Yes',
        billAccount: 'Yes',
        billAddress: 'No',
        packetSigned: 'No',
        agreementSigned: 'Yes',
      },
      { utilityBill: 'The last page is missing.', documents: 'Ask for the first page.' },
    )
    const again = readyToCheckAgain(checklist, [
      fix('billAddress', true, 'The last page is missing.'),
      fix('packet', false, 'Ask for the first page.'),
    ])
    expect(again).toEqual(
      review({ packetSigned: 'No', agreementSigned: 'Yes' }, { documents: 'Ask for the first page.' }),
    )
  })

  it('can be saved as it is', () => {
    const checklist = review({ parcelName: 'No', parcelOwner: 'Trust', parcelDeed: 'No' })
    const again = readyToCheckAgain(checklist, [fix('deed', true)])
    expect(asked(questions, again.answers).some((q) => again.answers[q.id])).toBe(false)
    expect(openFollowUps(again, true)).toEqual([])
    expect(missingNotes(again, true)).toEqual([])
  })
})
