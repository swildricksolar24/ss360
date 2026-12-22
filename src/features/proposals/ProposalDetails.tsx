import Typography from '@mui/material/Typography'
import type { SavedProposal } from '../../api/types'
import { ListRow, RowList } from '../../components/data'
import { FormSection } from '../../components/form'
import { formatCurrency } from '../../lib/format'
import { proposalParts } from '../settings/proposalParts'

/** What was filled in on the proposal form, to read. */
export function ProposalDetails({ content, equipment }: Pick<SavedProposal, 'content' | 'equipment'>) {
  const money: [string, number | null][] = [
    ['Down Payment', content.downPayment],
    ['Consultant Discount', content.consultantDiscount],
    ['Dealer Discount', content.dealerDiscount],
    ...content.allowances.map((a): [string, number] => [`Allowance: ${a.type}`, a.amount]),
  ]
  const facts: [string, string][] = [
    ...money.filter(([, n]) => n).map(([label, n]): [string, string] => [label, formatCurrency(n)]),
    ...(content.rebateCode ? ([['Rebate Code', content.rebateCode]] as [string, string][]) : []),
    [
      'Customer sees',
      proposalParts
        .filter((p) => content.show.includes(p.id))
        .map((p) => p.label)
        .join(', ') || 'Nothing extra',
    ],
    ['Roof Penetration Warranty', `${content.roofWarranty}, 10 years`],
    ['Workmanship Warranty', `${content.workmanshipWarranty}, 10 years`],
  ]
  return (
    <>
      <FormSection title="Equipment">
        {equipment.length ? (
          <RowList label="Equipment">
            {equipment.map((e) => (
              <ListRow
                key={`${e.part}-${e.name}`}
                dense
                title={e.name}
                detail={e.part}
                end={`Qty ${e.qty}`}
              />
            ))}
          </RowList>
        ) : (
          <Typography color="textSecondary">No equipment yet.</Typography>
        )}
        {content.arrays.length > 0 && (
          <RowList label="Arrays" showLabel>
            {content.arrays.map((a, i) => (
              <ListRow
                key={i}
                dense
                title={`Array ${i + 1}`}
                detail={`${a.assembly}. ${a.installType}, azimuth ${a.azimuth}°, pitch ${a.pitch}°`}
                end={`${a.qty} panels`}
              />
            ))}
          </RowList>
        )}
      </FormSection>
      <FormSection title="Price and options">
        <RowList label="Price and options">
          {facts.map(([label, value]) => (
            <ListRow key={label} dense detail={label} end={value} />
          ))}
        </RowList>
      </FormSection>
    </>
  )
}
