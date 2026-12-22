import type { ProposalPart } from '../../api/types'

/** The live portal's names and descriptions. */
export const proposalParts: { id: ProposalPart; label: string; description: string }[] = [
  { id: 'cashFlow', label: 'Cash Flow', description: 'The complete cash flow, in its own section' },
  {
    id: 'costBreakdown',
    label: 'Cost Breakdown',
    description: 'Line item cost estimates in the System Cost section',
  },
  {
    id: 'manufacturerDetails',
    label: 'Manufacturer (Mfr.) Details',
    description: 'Type, manufacturer and quantity in the Equipment section',
  },
  { id: 'payment', label: 'Payment', description: 'The payment schedule in the System Cost section' },
  { id: 'pricePerWatt', label: 'Price Per Watt (PPW)', description: 'PPW in the cost overview' },
  { id: 'proposalName', label: 'Proposal Name', description: "The proposal's name on its cover page" },
  { id: 'stfBuyout', label: 'STF Buyout', description: 'STF Lease buyout values in the System Cost section' },
]
