import { describe, expect, it } from 'vitest'
import type { OrderReview } from '../../api/types'
import { statusAfter } from './officeRules'
import {
  answeredIn,
  approvalWarning,
  asked,
  decision,
  missingNotes,
  noAnswers,
  openFollowUps,
  reviewParts,
  reviewStatuses,
  sameReview,
  withAnswer,
  withoutDecision,
} from './orderReview'

/** Answers given one after the other, as on the form. */
const answering = (answers: Record<string, string>, from: OrderReview = noAnswers) =>
  Object.entries(answers).reduce((review, [id, value]) => withAnswer(review, id, value), from)

const documents = { packetSigned: 'Yes', agreementSigned: 'Yes' }
const engineering = { siteSuitable: 'Yes', changeOrder: 'No' }
const validation = { billProvided: 'Yes', billAccount: 'Yes', billAddress: 'Yes', parcelName: 'Yes' }
const complete = answering({ ...validation, ...documents, ...engineering })

const askedIn = (review: OrderReview, financed = false) =>
  reviewParts(financed)
    .flatMap((p) => p.groups)
    .flatMap((g) => asked(g.questions, review.answers))
    .map((q) => q.id)

describe('the processing checklist', () => {
  it('asks about the lender only on financed orders', () => {
    expect(askedIn(noAnswers)).not.toContain('financeApproved')
    expect(askedIn(noAnswers)).not.toContain('requirementMet')
    expect(askedIn(noAnswers, true)).toEqual(expect.arrayContaining(['financeApproved', 'requirementMet']))
  })

  it.each([
    [{ billProvided: 'Yes' }, ['billAccount', 'billAddress']],
    [{ billProvided: 'N/A' }, ['billReason']],
    [{ parcelName: 'No' }, ['parcelOwner']],
    [{ parcelName: 'No', parcelOwner: 'Trust' }, ['parcelDeed']],
    [{ parcelName: 'No', parcelOwner: 'Trust', parcelDeed: 'Yes' }, ['parcelTrustee']],
    [{ parcelName: 'No', parcelOwner: 'Business' }, ['parcelArticles']],
    [{ parcelName: 'No', parcelOwner: 'Business', parcelArticles: 'Yes' }, ['parcelMember']],
    [{ financeNameParcel: 'No' }, ['financeOwner']],
    [{ financeApproved: 'No' }, ['financeConditional']],
    [{ changeOrder: 'Yes' }, ['changeSigned']],
    [{ orderApproved: 'No' }, ['needsRep']],
  ])('%o leads to %s', (answers, followUps) => {
    const review = answering(answers)
    expect(askedIn(review, true)).toEqual(expect.arrayContaining(followUps))
    expect(openFollowUps(review, true)).toEqual(followUps)
  })

  it('forgets follow-ups that are no longer asked', () => {
    const review = answering({ parcelName: 'No', parcelOwner: 'Trust', parcelDeed: 'Yes' })
    expect(withAnswer(review, 'parcelName', 'Yes').answers).toEqual({ parcelName: 'Yes' })
    expect(withAnswer(review, 'parcelName', undefined).answers).toEqual({})
  })

  it('needs a note with N/A, and with another reason for no bill', () => {
    const review = answering({ parcelName: 'N/A', billProvided: 'N/A', billReason: 'Other' })
    expect(missingNotes(review, false)).toEqual(['billReason', 'parcel'])
    const written = { ...review, notes: { billReason: 'New meter', parcel: '  ' } }
    expect(missingNotes(written, false)).toEqual(['parcel'])
    expect(missingNotes(answering({ billProvided: 'N/A', billReason: 'Off Grid' }), false)).toEqual([])
  })

  it('counts a question once its follow-ups are answered too', () => {
    const [part] = reviewParts(false)
    expect(answeredIn(part, answering({ billProvided: 'Yes', billAccount: 'Yes' })).answered).toBe(0)
    expect(answeredIn(part, answering(validation))).toEqual({ answered: 2, all: 2 })
  })

  it('works out Document and Engineering Status', () => {
    expect(reviewStatuses(noAnswers, false)).toEqual({
      documentStatus: 'Pending Review',
      engineeringStatus: 'Pending Review',
    })
    expect(reviewStatuses(answering({ siteSuitable: 'Yes' }), false).engineeringStatus).toBe('Under Review')
    expect(reviewStatuses(complete, false)).toEqual({
      documentStatus: 'Approved',
      engineeringStatus: 'Approved',
    })
    // A financed order has one more question about its documents.
    expect(reviewStatuses(complete, true).documentStatus).toBe('Pending Review')
    expect(reviewStatuses(answering({ agreementSigned: 'No' }), false).documentStatus).toBe('Rejected')
    expect(
      reviewStatuses(answering({ changeOrder: 'Yes', changeSigned: 'No' }), false).engineeringStatus,
    ).toBe('Rejected')
  })
})

describe('the decision', () => {
  it.each([
    [{ orderApproved: 'Yes' }, 'Approved'],
    [{ orderApproved: 'No', needsRep: 'Yes' }, 'Attention Required'],
    [{ orderApproved: 'No', needsRep: 'No' }, 'Rejected'],
    [{ orderApproved: 'No' }, undefined],
  ])('%o makes the order %s', (answers, status) => {
    const review = answering(answers, complete)
    expect(decision(review)).toBe(status)
    expect(statusAfter('Under Review', review, true)).toBe(status ?? 'Under Review')
  })

  it('has to be made again when an earlier answer changes', () => {
    const approved = answering({ orderApproved: 'Yes' }, complete)
    expect(decision(withAnswer(approved, 'siteSuitable', 'No'))).toBeUndefined()
    expect(sameReview(withoutDecision(approved), complete)).toBe(true)
  })

  it('warns before approving what was rejected or is still open', () => {
    expect(approvalWarning(complete, false)).toBeUndefined()
    const badDocuments = withAnswer(complete, 'packetSigned', 'No')
    const badEngineering = withAnswer(complete, 'siteSuitable', 'No')
    expect(approvalWarning(badDocuments, false)).toMatch(/^The Document Approval section/)
    expect(approvalWarning(badEngineering, false)).toMatch(/^The Engineering section/)
    expect(approvalWarning(withAnswer(badDocuments, 'siteSuitable', 'No'), false)).toMatch(/^Both/)
    expect(approvalWarning(withAnswer(complete, 'changeOrder', undefined), false)).toMatch(/^1 question is/)
  })

  it('starts the review once someone has the order and a question is answered', () => {
    const started = answering({ billProvided: 'No' })
    expect(statusAfter('Pending Review', started, false)).toBe('Pending Review')
    expect(statusAfter('Pending Review', noAnswers, true)).toBe('Pending Review')
    expect(statusAfter('Pending Review', started, true)).toBe('Under Review')
    expect(statusAfter('Attention Required', started, true)).toBe('Under Review')
  })
})
