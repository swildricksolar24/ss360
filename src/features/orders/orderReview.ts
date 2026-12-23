import type { OrderReview, OrderStatus } from '../../api/types'

/** What an answer means for the order, in live's words. */
export type ReviewResult = 'Proceed' | 'Attention Required' | 'Reject'

export interface ReviewOption {
  value: string
  result?: ReviewResult
  /** The group's notes have to say why. */
  needsNote?: boolean
  /** A box of its own for notes about this answer. */
  noteBox?: { id: string; label: string; required?: boolean }
  /** Asked only after this answer. */
  then?: ReviewQuestion[]
}

export interface ReviewQuestion {
  id: string
  text: string
  options: ReviewOption[]
  /** Picked from a list instead of buttons. */
  asList?: boolean
  financedOnly?: boolean
}

export interface ReviewGroup {
  /** Also where the group's notes are kept. */
  id: string
  title?: string
  financedOnly?: boolean
  questions: ReviewQuestion[]
}

export interface ReviewPart {
  title: string
  groups: ReviewGroup[]
}

const proceed: ReviewOption = { value: 'Yes', result: 'Proceed' }
const reject: ReviewOption = { value: 'No', result: 'Reject' }
const notApplicable: ReviewOption = { value: 'N/A', result: 'Proceed', needsNote: true }

/** Who owns the parcel, when it isn't a person on the agreement. Asked for two different questions. */
const ownedBy = (id: string): ReviewQuestion => ({
  id: `${id}Owner`,
  text: 'Is the name on the parcel a Trust or Business?',
  options: [
    {
      value: 'Trust',
      then: [
        {
          id: `${id}Deed`,
          text: 'Was a copy of the Special Warranty Deed provided?',
          options: [
            {
              value: 'Yes',
              then: [
                {
                  id: `${id}Trustee`,
                  text: 'Does the name of the trustee match at least 1 name on the Agreement?',
                  options: [proceed, reject],
                },
              ],
            },
            reject,
          ],
        },
      ],
    },
    {
      value: 'Business',
      then: [
        {
          id: `${id}Articles`,
          text: 'Was a copy of the Articles of Organization provided?',
          options: [
            {
              value: 'Yes',
              then: [
                {
                  id: `${id}Member`,
                  text: 'Does the name of a member of the organization match at least 1 name on the Agreement?',
                  options: [proceed, reject],
                },
              ],
            },
            reject,
          ],
        },
      ],
    },
    reject,
  ],
})

/** What the office checks on a submitted order: live's four parts and questions, in its order. */
const orderReview: ReviewPart[] = [
  {
    title: 'Order Validation',
    groups: [
      {
        id: 'utilityBill',
        title: 'Utility Bill',
        questions: [
          {
            id: 'billProvided',
            text: 'Was a Utility Bill Provided?',
            options: [
              {
                value: 'Yes',
                then: [
                  {
                    id: 'billAccount',
                    text: 'Was an Account Number Provided?',
                    options: [proceed, reject],
                  },
                  {
                    id: 'billAddress',
                    text: 'Does the Address on the Utility Bill Match the Site Address?',
                    options: [proceed, reject],
                  },
                ],
              },
              { value: 'No' },
              {
                value: 'N/A',
                then: [
                  {
                    id: 'billReason',
                    text: 'Reason',
                    asList: true,
                    options: [
                      { value: 'New Build' },
                      { value: 'Under Construction' },
                      { value: 'Off Grid' },
                      { value: 'System Add On' },
                      {
                        value: 'Other',
                        noteBox: { id: 'billReason', label: 'Add Notes', required: true },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'parcel',
        title: 'Parcel Assessor Information',
        questions: [
          {
            id: 'parcelName',
            text: 'Does the name on the Parcel match at least 1 name on the Installation Agreement?',
            options: [proceed, { value: 'No', then: [ownedBy('parcel')] }, notApplicable],
          },
        ],
      },
      {
        id: 'financed',
        title: 'Financed Projects',
        financedOnly: true,
        questions: [
          {
            id: 'financeNameAgreement',
            text: 'Does the name on the Financing Portal match at least 1 name on the Agreement?',
            options: [proceed, reject, notApplicable],
          },
          {
            id: 'financeNameParcel',
            text: 'Does the name on the Financing Portal match the name on the Parcel?',
            options: [proceed, { value: 'No', then: [ownedBy('finance')] }, notApplicable],
          },
          {
            id: 'financeApproved',
            text: 'Is the status of the Financing Portal Approved?',
            options: [
              proceed,
              {
                value: 'No',
                then: [
                  {
                    id: 'financeConditional',
                    text: 'Is it conditional approval?',
                    options: [proceed, reject],
                  },
                ],
              },
              notApplicable,
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Document Approval',
    groups: [
      {
        id: 'documents',
        questions: [
          {
            id: 'packetSigned',
            text: 'Has the Utility Packet been signed by the Utility account holder?',
            options: [proceed, reject, notApplicable],
          },
          {
            id: 'agreementSigned',
            text: 'Has the Agreement been signed by the correct person?',
            options: [proceed, reject, notApplicable],
          },
          {
            id: 'requirementMet',
            text: 'If Financed AND conditionally approved, has the requirement been met?',
            financedOnly: true,
            options: [proceed, reject, notApplicable],
          },
        ],
      },
    ],
  },
  {
    title: 'Engineering',
    groups: [
      {
        id: 'engineering',
        questions: [
          {
            id: 'siteSuitable',
            text: 'Is the site suitable for installation?',
            options: [proceed, reject].map((o) => ({
              ...o,
              noteBox: { id: 'survey', label: 'Survey Notes' },
            })),
          },
          {
            id: 'changeOrder',
            text: 'Is a change order required?',
            options: [
              {
                value: 'Yes',
                then: [
                  {
                    id: 'changeSigned',
                    text: 'Has the Change Order been signed by necessary parties?',
                    options: [proceed, reject],
                  },
                ],
              },
              { value: 'No', result: 'Proceed' },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Order Approval',
    groups: [
      {
        id: 'approval',
        questions: [
          {
            id: 'orderApproved',
            text: 'Is this order approved?',
            options: [
              proceed,
              {
                value: 'No',
                then: [
                  {
                    id: 'needsRep',
                    text: 'Does this order require attention from the Account Rep?',
                    options: [
                      { value: 'Yes', result: 'Attention Required' },
                      { value: 'No', result: 'Reject' },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
]
const [, documentsPart, engineeringPart, approvalPart] = orderReview

export const noAnswers: OrderReview = { answers: {}, notes: {} }

type Answers = OrderReview['answers']

/** The parts, without what is only asked about financed orders when this one isn't. */
export const reviewParts = (financed: boolean): ReviewPart[] =>
  financed
    ? orderReview
    : orderReview.map((part) => ({
        ...part,
        groups: part.groups
          .filter((g) => !g.financedOnly)
          .map((g) => ({ ...g, questions: g.questions.filter((q) => !q.financedOnly) })),
      }))

export const picked = (question: ReviewQuestion, answers: Answers) =>
  question.options.find((o) => o.value === answers[question.id])

/** The questions, each followed by those its answer leads to. */
export const asked = (questions: ReviewQuestion[], answers: Answers): ReviewQuestion[] =>
  questions.flatMap((q) => [q, ...asked(picked(q, answers)?.then ?? [], answers)])

const questionsOf = (part: ReviewPart) => part.groups.flatMap((g) => g.questions)
const isAnswered = (question: ReviewQuestion, answers: Answers) =>
  asked([question], answers).every((q) => answers[q.id] !== undefined)

/** How many of a part's questions are answered. One that leads to others counts once they are too. */
export function answeredIn(part: ReviewPart, { answers }: OrderReview) {
  const all = questionsOf(part)
  return { answered: all.filter((q) => isAnswered(q, answers)).length, all: all.length }
}

const rejected = (part: ReviewPart, { answers }: OrderReview) =>
  asked(questionsOf(part), answers).some((q) => picked(q, answers)?.result === 'Reject')

/**
 * Document and Engineering Status. Live doesn't show exactly when they change, so this is the
 * prototype's rule: any "Reject" rejects it, every answer approves it, and until then it's in review.
 */
export function reviewStatuses(
  review: OrderReview,
  financed: boolean,
): { documentStatus: 'Pending Review' | 'Approved' | 'Rejected'; engineeringStatus: EngineeringResult } {
  const parts = reviewParts(financed)
  const statusOf = (part: ReviewPart) => {
    if (rejected(part, review)) return 'Rejected'
    const { answered, all } = answeredIn(part, review)
    return answered === all ? 'Approved' : null
  }
  const engineering = parts.find((p) => p.title === engineeringPart.title)!
  const started = asked(questionsOf(engineering), review.answers).some((q) => review.answers[q.id])
  return {
    documentStatus: statusOf(parts.find((p) => p.title === documentsPart.title)!) ?? 'Pending Review',
    engineeringStatus: statusOf(engineering) ?? (started ? 'Under Review' : 'Pending Review'),
  }
}
type EngineeringResult = 'Pending Review' | 'Under Review' | 'Approved' | 'Rejected'

const approvalIds = asked(questionsOf(approvalPart), { orderApproved: 'No' }).map((q) => q.id)

/** The review without the last part's answer, which only stands while the others stay as they were. */
export const withoutDecision = (review: OrderReview): OrderReview => ({
  ...review,
  answers: Object.fromEntries(Object.entries(review.answers).filter(([id]) => !approvalIds.includes(id))),
})

/** The review with one more answer, or without it. Follow-ups that are no longer asked go too. */
export function withAnswer(review: OrderReview, id: string, value: string | undefined): OrderReview {
  const before = approvalIds.includes(id) ? review : withoutDecision(review)
  const answers = { ...before.answers, [id]: value }
  const known = new Set(asked(orderReview.flatMap(questionsOf), answers).map((q) => q.id))
  return {
    ...before,
    answers: Object.fromEntries(
      Object.entries(answers).filter(([key, answer]) => answer !== undefined && known.has(key)),
    ),
  }
}

/** Where the order goes once these answers are saved. Undefined while nothing has been decided. */
export function decision({ answers }: OrderReview): OrderStatus | undefined {
  if (answers.orderApproved === 'Yes') return 'Approved'
  if (answers.orderApproved === 'No' && answers.needsRep)
    return answers.needsRep === 'Yes' ? 'Attention Required' : 'Rejected'
  return undefined
}

/** The notes that still have to be written, by where they are kept. */
export function missingNotes(review: OrderReview, financed: boolean): string[] {
  const { answers, notes } = review
  const groups = reviewParts(financed).flatMap((p) => p.groups)
  const needed = groups.flatMap((g) =>
    asked(g.questions, answers).flatMap((q) => {
      const option = picked(q, answers)
      return [...(option?.needsNote ? [g.id] : []), ...(option?.noteBox?.required ? [option.noteBox.id] : [])]
    }),
  )
  return [...new Set(needed)].filter((id) => !notes[id]?.trim())
}

/** Questions a chosen answer led to that are still open, e.g. the reason for no utility bill. */
export function openFollowUps({ answers }: OrderReview, financed: boolean): string[] {
  return reviewParts(financed)
    .flatMap(questionsOf)
    .filter((q) => answers[q.id] !== undefined)
    .flatMap((q) => asked([q], answers).slice(1))
    .filter((q) => answers[q.id] === undefined)
    .map((q) => q.id)
}

/** Live asks again before approving an order with a rejected part. Here also with questions still open. */
export function approvalWarning(review: OrderReview, financed: boolean): string | undefined {
  const documents = rejected(documentsPart, review)
  const engineering = rejected(engineeringPart, review)
  if (documents && engineering)
    return 'Both the Document Approval and Engineering sections have been rejected. Are you sure you want to confirm the order?'
  if (documents)
    return 'The Document Approval section has been rejected. Are you sure you want to confirm the order?'
  if (engineering)
    return 'The Engineering section has been rejected. Are you sure you want to confirm the order?'
  const open = reviewParts(financed)
    .filter((p) => p.title !== approvalPart.title)
    .reduce((sum, p) => sum + answeredIn(p, review).all - answeredIn(p, review).answered, 0)
  if (open)
    return `${open === 1 ? '1 question is' : `${open} questions are`} not answered yet. Are you sure you want to confirm the order?`
  return undefined
}

/** Whether two reviews say the same. */
export const sameReview = (a: OrderReview, b: OrderReview) =>
  [...Object.keys(a.answers), ...Object.keys(b.answers)].every((id) => a.answers[id] === b.answers[id]) &&
  [...Object.keys(a.notes), ...Object.keys(b.notes)].every(
    (id) => (a.notes[id] ?? '') === (b.notes[id] ?? ''),
  )
