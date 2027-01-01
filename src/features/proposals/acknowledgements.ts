import type { AcknowledgementId, ProposalPlan } from '../../api/types'

interface Statement {
  id: AcknowledgementId
  text: string
  /** What it takes, one per line. */
  points?: readonly string[]
}

/** What an order needs to be approved, in place of live's questions. "Financing" is only for financed plans. */
export function acknowledgementGroups(plan: Pick<ProposalPlan, 'termMonths'> | undefined) {
  const groups: { title: string; statements: Statement[] }[] = [
    {
      title: 'Property Verification',
      statements: [
        {
          id: 'property',
          text: 'If the home was purchased within the last 3 months, a copy of the deed is needed for the order to be approved.',
        },
      ],
    },
    {
      title: 'Utility Bill',
      statements: [
        {
          id: 'utilityBill',
          text: 'A utility bill is needed to process any utility documents. It has to show:',
          points: [
            'The property address, matching the site address',
            'The entire utility account number',
            'A name that matches the utility packet',
          ],
        },
      ],
    },
    ...(plan?.termMonths
      ? [
          {
            title: 'Financing',
            statements: [
              {
                id: 'financing' as const,
                text: 'The customer has to be pre-qualified or approved by the financing company.',
              },
            ],
          },
        ]
      : []),
    {
      title: 'Document Verification',
      statements: [
        { id: 'utilityPacket', text: 'The utility packet will be signed by the utility account holder.' },
        {
          id: 'agreement',
          text: 'The installation agreement will be signed by the financially responsible party.',
        },
      ],
    },
  ]
  return groups
}

export const acknowledgementIds = (plan: Pick<ProposalPlan, 'termMonths'> | undefined) =>
  acknowledgementGroups(plan).flatMap((g) => g.statements.map((s) => s.id))

/** Every statement is checked. That is all an order needs to go in. */
export const isAcknowledged = (
  checked: readonly AcknowledgementId[],
  plan: Pick<ProposalPlan, 'termMonths'> | undefined,
) => acknowledgementIds(plan).every((id) => checked.includes(id))
