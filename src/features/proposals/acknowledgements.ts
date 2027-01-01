import type { ProposalPlan } from '../../api/types'

interface Statement {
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
          text: 'If the home was purchased within the last 3 months, a copy of the deed is needed for the order to be approved.',
        },
      ],
    },
    {
      title: 'Utility Bill',
      statements: [
        {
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
                text: 'The customer has to be pre-qualified or approved by the financing company.',
              },
            ],
          },
        ]
      : []),
    {
      title: 'Document Verification',
      statements: [
        { text: 'The utility packet will be signed by the utility account holder.' },
        {
          text: 'The installation agreement will be signed by the financially responsible party.',
        },
      ],
    },
  ]
  return groups
}
