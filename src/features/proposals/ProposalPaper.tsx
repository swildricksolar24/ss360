import Box from '@mui/material/Box'
import { useTheme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import type { CustomerProposal, ProposalPart } from '../../api/types'
import { PlainTable, type PlainColumn } from '../../components/data'
import { formatCurrency, formatDate, formatDollars, formatNumber } from '../../lib/format'
import { textStyle } from '../../theme'
import { DesignDrawing } from './DesignDrawing'
import { drawnArrays, hasPicture } from './designPicture'
import { PaperFacts, PaperPage, paperPad, PaperSection } from './PaperPage'
import { ProductionChart } from './ProductionChart'
import { assumptions, cashFlow, type CashFlowYear } from './savings'

const kindWords = { solar: 'Energy System', addOn: 'Add-On', service: 'Service Work' } as const
const steps: [title: string, text: string][] = [
  ['Site Survey', 'We visit to check the roof and the electrical panel.'],
  ['Design and Permits', 'We finish the design and send it to the city and the utility.'],
  ['Installation', 'Our crew installs the system.'],
  ['Inspection', 'The city and the utility check the work.'],
  ['Power On', 'The utility gives permission, and the system is switched on.'],
]
const money = (amount: number | null) => (amount ? formatCurrency(amount) : null)
const less = (amount: number) => (amount ? `-${formatCurrency(amount)}` : null)

export interface ProposalPaperProps {
  proposal: CustomerProposal
  /** On a page of its own, not in a window: its title is then the page's. */
  ownPage?: boolean
}

/** A plan of a proposal, as the customer sees it: in the dealer's colors, with the parts the dealer picked. */
export function ProposalPaper({ proposal, ownPage = false }: ProposalPaperProps) {
  const { customer, dealer, plan, system, equipment, warranties } = proposal
  const shows = (part: ProposalPart) => proposal.show.includes(part)
  const level = ownPage ? 2 : 3
  const design = { arrays: drawnArrays(system.arrays), image: system.image, location: system.location }
  const years = cashFlow(proposal)
  const offset =
    system.productionKwh && system.usageKwh
      ? `${Math.round((system.productionKwh / system.usageKwh) * 100)}%`
      : null
  const company = plan.name.startsWith(plan.company) ? plan.name : `${plan.company} ${plan.name}`
  const highlights: [string, string | null][] = [
    ['System Size', system.kw ? `${system.kw.toFixed(2)} kW` : null],
    ['Year 1 Production', system.productionKwh ? `${formatNumber(system.productionKwh)} kWh` : null],
    ['Solar Offset', offset],
    ['Net Cost', formatCurrency(plan.netCost)],
    ['Monthly Payment', money(plan.monthlyPayment)],
  ]
  const owed =
    plan.amountFinanced ??
    plan.grossCost + plan.allowance - plan.specialDiscount - plan.rebate - plan.initialInvestment

  return (
    <PaperPage label={`Proposal for ${customer.name}`}>
      <Cover proposal={proposal} ownPage={ownPage} />
      <Box
        component="dl"
        aria-label="At a glance"
        sx={{
          m: 0,
          px: paperPad,
          py: 2.5,
          display: 'grid',
          gap: 2,
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          bgcolor: 'st.selected',
          breakInside: 'avoid',
        }}
      >
        {highlights.map(
          ([name, value]) =>
            value && (
              <div key={name}>
                <Typography component="dt" variant="body2" color="textSecondary">
                  {name}
                </Typography>
                <Box component="dd" sx={{ m: 0, ...textStyle.sectionTitle }}>
                  {value}
                </Box>
              </div>
            ),
        )}
      </Box>

      <PaperSection title={proposal.kind === 'service' ? 'Service Detail' : 'System Detail'} level={level}>
        {hasPicture(design) && (
          <Box sx={{ display: 'flex', breakInside: 'avoid' }}>
            <DesignDrawing design={design} />
          </Box>
        )}
        <PlainTable
          label="Equipment"
          rows={equipment}
          getRowId={(e, i) => `${e.name}-${i}`}
          emptyText="No equipment."
          columns={[
            ...(shows('manufacturerDetails') ? [{ label: 'Type', render: typeOf, noWrap: true }] : []),
            { label: 'Description', render: (e) => e.name },
            ...(shows('manufacturerDetails') ? [{ label: 'Mfr.', render: makerOf }] : []),
            { label: 'Qty', render: (e) => formatNumber(e.qty), align: 'right' },
            {
              label: 'Warranty',
              render: (e) => (e.warrantyYears ? `${e.warrantyYears} years` : '--'),
              align: 'right',
              noWrap: true,
            },
          ]}
        />
      </PaperSection>

      <PaperSection title="Cost" level={level}>
        <PaperFacts
          facts={[
            [plan.monthlyPayment === null ? 'Purchase' : 'Loan', company],
            ['System Net Cost', formatCurrency(plan.netCost)],
            ['Monthly Payment', money(plan.monthlyPayment)],
            ['Term (Months)', plan.termMonths ? formatNumber(plan.termMonths) : null],
            ['Annual Percentage Rate (APR)', plan.apr !== null && `${plan.apr}%`],
            ['Down Payment', money(plan.initialInvestment)],
            ['Loan Amount', money(plan.amountFinanced)],
            ['Price Per Watt', shows('pricePerWatt') && money(plan.pricePerWatt)],
          ]}
        />
        {shows('costBreakdown') && (
          <>
            <SmallTitle level={level}>Cost Breakdown</SmallTitle>
            <PaperFacts
              facts={[
                ['System Cost', formatCurrency(plan.systemCost)],
                ['Promotional Discount', less(plan.promotionalDiscount)],
                ['System Gross Cost', formatCurrency(plan.grossCost)],
                ['Allowance', money(plan.allowance)],
                ['Special Discount', less(plan.specialDiscount)],
                ['Rebate', less(plan.rebate)],
                ['All Incentives', less(plan.incentives)],
                ['System Net Cost', formatCurrency(plan.netCost)],
              ]}
            />
          </>
        )}
        {shows('payment') && (
          <>
            <SmallTitle level={level}>Payment Schedule</SmallTitle>
            <PaperFacts
              facts={[
                ['Down payment, when you sign', money(plan.initialInvestment)],
                plan.monthlyPayment === null
                  ? ['Balance, once installed', money(owed)]
                  : [`${plan.termMonths} monthly payments`, `${formatCurrency(plan.monthlyPayment)} each`],
              ]}
            />
          </>
        )}
        <Note>
          {plan.monthlyPayment !== null &&
            `The monthly payment is for automatic payments, with the tax credit paid toward the loan. Without the tax credit it is ${formatCurrency(plan.monthlyPaymentItcUnpaid)}. `}
          {plan.rebate > 0 && 'Rebates are paid to you once the system is paid in full. '}
          The agreement has the final amounts and terms.
        </Note>
      </PaperSection>

      {system.productionKwh > 0 && (
        <PaperSection title="Production" level={level}>
          <PaperFacts
            facts={[
              ['Current Yearly Usage', system.usageKwh ? `${formatNumber(system.usageKwh)} kWh` : null],
              ['Year 1 Production', `${formatNumber(system.productionKwh)} kWh`],
            ]}
          />
          <ProductionChart yearlyKwh={system.productionKwh} />
        </PaperSection>
      )}

      {years.length > 0 && (
        <PaperSection title={`Savings Over ${assumptions.years} Years`} level={level}>
          <Savings years={years} />
          {shows('cashFlow') && (
            <>
              <SmallTitle level={level}>Cash Flow</SmallTitle>
              <PlainTable
                label="Cash Flow"
                rows={years}
                getRowId={(y) => String(y.year)}
                emptyText=""
                columns={cashFlowColumns}
              />
            </>
          )}
          <Note>
            Estimates, not a promise. They start from {formatCurrency(system.pricePerKwh)} per kWh with{' '}
            {customer.utility}, going up {assumptions.utilityIncrease * 100}% a year, and panels that make{' '}
            {assumptions.panelLoss * 100}% less each year.
          </Note>
        </PaperSection>
      )}

      <PaperSection title="Our Warranties" level={level}>
        <PaperFacts facts={warranties.map((w) => [w.covers, `${w.years} years`])} />
      </PaperSection>

      {proposal.kind !== 'service' && (
        <PaperSection title="What to Expect" level={level}>
          <Box component="ol" sx={{ typography: 'body2', m: 0, pl: 2.5, display: 'grid', gap: 1 }}>
            {steps.map(([title, text]) => (
              <Box key={title} component="li" sx={{ breakInside: 'avoid' }}>
                <Typography component="span" variant="subtitle2">
                  {title}.
                </Typography>{' '}
                <Typography component="span" variant="body2" color="textSecondary">
                  {text}
                </Typography>
              </Box>
            ))}
          </Box>
        </PaperSection>
      )}

      <Box sx={{ px: paperPad, py: 2.5, bgcolor: 'st.selected', breakInside: 'avoid' }}>
        <Typography variant="subtitle2" component="p">
          Questions? Talk to {dealer.consultant}
        </Typography>
        <Typography variant="body2" color="textSecondary">
          {dealer.company} · {dealer.phone}
        </Typography>
      </Box>
    </PaperPage>
  )
}

function Cover({ proposal, ownPage }: { proposal: CustomerProposal; ownPage: boolean }) {
  const theme = useTheme()
  const { customer, dealer, look } = proposal
  return (
    <Box sx={{ position: 'relative', breakInside: 'avoid' }}>
      {look.background !== 'default' && (
        <Box
          component="img"
          src={look.background}
          alt=""
          sx={{ display: 'block', width: '100%', aspectRatio: '3 / 1', objectFit: 'cover' }}
        />
      )}
      <Box
        sx={{ px: paperPad, py: 4, display: 'grid', gap: 3 }}
        // The dealer's own colors, not the app's.
        style={{
          backgroundColor: look.primaryColor,
          color: theme.palette.getContrastText(look.primaryColor),
        }}
      >
        {look.logo ? (
          <Box
            component="img"
            src={look.logo}
            alt={dealer.company}
            sx={{ maxWidth: 240, maxHeight: 56, objectFit: 'contain', objectPosition: 'left' }}
          />
        ) : (
          <Typography variant="h3" component="p">
            {dealer.company}
          </Typography>
        )}
        <Box sx={{ width: 64, height: 4 }} style={{ backgroundColor: look.secondaryColor }} />
        <Box>
          <Typography>A customized {kindWords[proposal.kind].toLowerCase()} proposal for</Typography>
          <Typography variant="h1" component={ownPage ? 'h1' : 'h3'}>
            {customer.name}
          </Typography>
          <Typography>{customer.address}</Typography>
        </Box>
        <Typography variant="body2" component="p">
          {proposal.proposalName && `${proposal.proposalName} · `}Proposal # {proposal.proposalNumber} ·{' '}
          {formatDate(proposal.date)} · Prepared by {dealer.consultant}
        </Typography>
      </Box>
    </Box>
  )
}

function Savings({ years }: { years: CashFlowYear[] }) {
  const sum = (key: 'withoutSolar' | 'withSolar') => years.reduce((total, y) => total + y[key], 0)
  const saved = years[years.length - 1].savedSoFar
  return (
    <PaperFacts
      facts={[
        ['Without Solar', formatDollars(sum('withoutSolar'))],
        ['With Solar', formatDollars(sum('withSolar'))],
        [saved >= 0 ? 'Est. Savings' : 'Est. Extra Cost', formatDollars(Math.abs(saved))],
        ['Average for Each Year', formatDollars(Math.abs(saved) / years.length)],
      ]}
    />
  )
}

const cashFlowColumns: PlainColumn<CashFlowYear>[] = [
  { label: 'Year', render: (y) => y.year },
  { label: 'Without Solar', render: (y) => formatDollars(y.withoutSolar), align: 'right', noWrap: true },
  { label: 'With Solar', render: (y) => formatDollars(y.withSolar), align: 'right', noWrap: true },
  { label: 'Saved So Far', render: (y) => formatDollars(y.savedSoFar), align: 'right', noWrap: true },
]
type Equipment = CustomerProposal['equipment'][number]
const typeOf = (e: Equipment) => e.type
const makerOf = (e: Equipment) => e.maker || '--'

const SmallTitle = ({ level, children }: { level: 2 | 3; children: string }) => (
  <Typography variant="h3" component={level === 2 ? 'h3' : 'h4'} sx={{ mt: 1, breakAfter: 'avoid' }}>
    {children}
  </Typography>
)
const Note = ({ children }: { children: React.ReactNode }) => (
  <Typography variant="body2" color="textSecondary">
    {children}
  </Typography>
)
