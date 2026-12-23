import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import type { AgreementSigner, ProjectDetails } from '../../api/types'
import { formatCurrency, formatNumber } from '../../lib/format'
import { columnTotal, monthKwh, toEntries } from '../sites/monthlyUsage'
import type { Signee } from '../sites/signees'
import { layout } from '../../theme'
import { AccountSection, Facts } from './AccountSection'

/** A number with its unit, or nothing when it wasn't given. */
const withUnit = (value: number | null, unit: string) =>
  value === null ? '' : `${formatNumber(value)}${unit}`

/** What the bill and usage come to, in the period they were given for. */
function usageFacts(details: ProjectDetails): { bill: string; usage: string } {
  const { usagePeriod, energyBill, usageKwh, monthlyUsage } = details
  if (usagePeriod === 'Detail') {
    const months = toEntries(monthlyUsage)
    const bill = columnTotal(months, 'bill')
    const usage = months.reduce((sum, month) => sum + monthKwh(month), 0)
    return {
      bill: bill ? `${formatCurrency(bill)} a year` : '',
      usage: usage ? `${formatNumber(usage)} kWh a year, given by month` : '',
    }
  }
  const monthly = usagePeriod === 'Monthly'
  const bill = energyBill === null ? '' : `${formatCurrency(energyBill)} a ${monthly ? 'month' : 'year'}`
  if (usageKwh === null) return { bill, usage: '' }
  const yearly = `${formatNumber(usageKwh * (monthly ? 12 : 1))} kWh a year`
  return { bill, usage: monthly ? `${formatNumber(usageKwh)} kWh a month, ${yearly}` : yearly }
}

/** Two cards side by side where there's room, which depends on the menus as well as the screen. */
const Pair = ({ children }: { children: ReactNode }) => (
  <Box
    sx={{
      display: 'grid',
      gap: { xs: 2, lg: 3 },
      gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${layout.pairedCardMinWidth}px), 1fr))`,
    }}
  >
    {children}
  </Box>
)

export interface ProjectDetailsCardsProps {
  details: ProjectDetails
  signees: Signee[]
}

/**
 * What is on file for one site, in the live portal's Details cards and order, laid out like the form. Its address is on
 * <SiteCard>. "Edit details" swaps these cards for <ProjectDetailsForm>.
 */
export function ProjectDetailsCards({ details: d, signees }: ProjectDetailsCardsProps) {
  const { bill, usage } = usageFacts(d)
  const agreement = (title: string, { signeeEmail, autoSend }: AgreementSigner) => {
    const signee = signees.find((s) => s.email === signeeEmail)
    return (
      <AccountSection title={title}>
        <Facts
          columns={2}
          items={[
            ['Authorized Signee', signee?.name],
            ['Email', signeeEmail],
            ['Title', signee?.title],
            ['Auto Send Document', autoSend ? 'Yes' : 'No'],
          ]}
        />
      </AccountSection>
    )
  }
  return (
    <>
      <AccountSection title="Utility">
        <Facts
          columns={2}
          required={['Utility', 'Rate Plan']}
          items={[
            ['Utility', d.utility],
            ['Rate Plan', d.ratePlan],
            ['Account #', d.utilityAccount],
            ['Meter #', d.meterNumber],
            ['Energy Bill', bill],
            ['Usage', usage],
            ['Desired Offset', withUnit(d.desiredOffset, '%')],
            ['Demand', withUnit(d.demandKw, ' kW')],
          ]}
        />
      </AccountSection>
      <AccountSection title="MSP + Install Type">
        <Facts
          columns={2}
          required={['Service Rating']}
          items={[
            ['Service Rating', `${d.mainService.serviceRating} AMP`],
            ['Main Breaker', `${d.mainService.mainBreaker} AMP`],
            ['Busbar Rating', `${d.mainService.busbarRating} AMP`],
            ['Install Type', d.installType],
          ]}
        />
      </AccountSection>
      <AccountSection title="HOA Details">
        <Facts
          columns={2}
          items={[
            ['Is there an HOA?', d.hasHoa === null ? '' : d.hasHoa ? 'Yes' : 'No'],
            ...(d.hasHoa ? [['Community Name', d.hoaCommunity] as [string, string]] : []),
          ]}
        />
      </AccountSection>
      <Pair>
        {agreement('Installation Agreement', d.installationAgreement)}
        {agreement('Utility Packet Agreement', d.utilityPacket)}
      </Pair>
    </>
  )
}
