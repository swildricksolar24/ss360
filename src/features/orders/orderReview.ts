import type { OrderReview } from '../../api/types'

export interface ReviewGroup {
  /** Also where the group's notes are kept. */
  id: string
  title?: string
  questions: [id: string, text: string][]
}

export interface ReviewPart {
  title: string
  groups: ReviewGroup[]
}

/** What the office checks on a submitted order: live's four parts, its questions, in its order. */
export const orderReview: ReviewPart[] = [
  {
    title: 'Order Validation',
    groups: [
      {
        id: 'utilityBill',
        title: 'Utility Bill',
        questions: [['billProvided', 'Was a Utility Bill Provided?']],
      },
      {
        id: 'parcel',
        title: 'Parcel Assessor Information',
        questions: [
          ['parcelName', 'Does the name on the Parcel match at least 1 name on the Installation Agreement?'],
        ],
      },
      {
        id: 'financed',
        title: 'Financed Projects',
        questions: [
          [
            'financeNameAgreement',
            'Does the name on the Financing Portal match at least 1 name on the Agreement?',
          ],
          ['financeNameParcel', 'Does the name on the Financing Portal match the name on the Parcel?'],
          ['financeApproved', 'Is the status of the Financing Portal Approved?'],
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
          ['packetSigned', 'Has the Utility Packet been signed by the Utility account holder?'],
          ['agreementSigned', 'Has the Agreement been signed by the correct person?'],
          ['requirementMet', 'If Financed AND conditionally approved, has the requirement been met?'],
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
          ['siteSuitable', 'Is the site suitable for installation?'],
          ['changeOrder', 'Is a change order required?'],
        ],
      },
    ],
  },
  {
    title: 'Order Approval',
    groups: [{ id: 'approval', questions: [['orderApproved', 'Is this order approved?']] }],
  },
]

/** How many of a part's questions the office has answered. */
export function answeredIn(part: ReviewPart, { answers }: OrderReview) {
  const ids = part.groups.flatMap((g) => g.questions.map(([id]) => id))
  return { answered: ids.filter((id) => answers[id] !== undefined).length, all: ids.length }
}
