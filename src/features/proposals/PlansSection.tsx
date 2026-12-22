import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import type { Theme } from '@mui/material/styles'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useState } from 'react'
import type { ProposalPlan } from '../../api/types'
import { ActionsMenu, StatusChip } from '../../components/data'
import { FormSection } from '../../components/form'
import { formatCurrency, formatNumber } from '../../lib/format'
import { radius, textStyle } from '../../theme'

type Row = [label: string, value: (plan: ProposalPlan) => string]
const percent = (n: number | null) => (n === null ? '--' : `${n}%`)

/** The live portal's rows, in its order. */
const rows: Row[] = [
  // Filled in by the credit check, which isn't rebuilt yet.
  ['Credit', () => '--'],
  ['System Cost', (p) => formatCurrency(p.systemCost)],
  ['Promotional Discount', (p) => formatCurrency(p.promotionalDiscount)],
  ['System Gross Cost', (p) => formatCurrency(p.grossCost)],
  ['Price Per Watt', (p) => formatCurrency(p.pricePerWatt)],
  ['kWh Cost', (p) => (p.kwhCost === null ? '--' : `$${p.kwhCost.toFixed(3)}`)],
  ['Initial Investment', (p) => formatCurrency(p.initialInvestment)],
  ['Amount Financed', (p) => formatCurrency(p.amountFinanced)],
  ['Monthly Payment', (p) => formatCurrency(p.monthlyPayment)],
  ['Monthly Payment (ITC Unpaid)', (p) => formatCurrency(p.monthlyPaymentItcUnpaid)],
  ['Term (Months)', (p) => formatNumber(p.termMonths)],
  ['APR (%)', (p) => percent(p.apr)],
  ['All Incentives', (p) => formatCurrency(p.incentives)],
  ['Rebate', (p) => formatCurrency(p.rebate)],
  ['Allowance', (p) => formatCurrency(p.allowance)],
  ['Commission', (p) => formatCurrency(p.commission)],
  ['Special Discount', (p) => formatCurrency(p.specialDiscount)],
  ['System Net Cost', (p) => formatCurrency(p.netCost)],
]
/** The figures most customers choose by. */
const main = ['Monthly Payment', 'System Net Cost']

export interface PlansSectionProps {
  plans: ProposalPlan[]
  /** What can be done with a plan. None once the proposal is closed. */
  actionsFor: (plan: ProposalPlan) => { label: string; onSelect: () => void }[]
}

/** Ways to pay, side by side. Phones and a lone accepted plan get a card per plan instead. */
export function PlansSection({ plans, actionsFor }: PlansSectionProps) {
  const narrow = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const [commissionShown, setCommissionShown] = useState(false)
  const accepted = plans.length === 1 && plans[0].status === 'Accepted'
  const value = ([label, get]: Row, plan: ProposalPlan) =>
    label === 'Commission' && !commissionShown ? '*****' : get(plan)

  const heading = (plan: ProposalPlan) => (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: plans.length > 1 ? 1 : 2,
        flexDirection: plans.length > 1 ? 'column' : 'row',
        flexWrap: 'wrap',
      }}
    >
      <Box>
        <Typography variant="h3" component="p" color="textPrimary">
          Plan {plan.letter}
        </Typography>
        <Typography variant="body2" color="textSecondary">
          {plan.company}
          <br />
          {plan.name}
        </Typography>
      </Box>
      <StatusChip label={plan.status} tone={plan.status === 'Not Sent' ? 'neutral' : undefined} />
      {actionsFor(plan).length > 0 && (
        <ActionsMenu
          size="small"
          label="Actions"
          fullLabel={`Actions for Plan ${plan.letter}`}
          actions={actionsFor(plan)}
        />
      )}
    </Box>
  )

  return (
    <FormSection
      title={accepted ? 'Accepted plan' : 'Plans'}
      description={
        accepted
          ? undefined
          : 'Only Plan A includes Credit Checks. For best results, use this plan to finalize all proposals.'
      }
    >
      {narrow || plans.length === 1 ? (
        plans.map((plan) => (
          <Box
            key={plan.letter}
            role="group"
            aria-label={`Plan ${plan.letter}`}
            sx={{
              display: 'grid',
              gap: 2,
              ...(plans.length > 1 && {
                p: 2,
                border: 1,
                borderColor: 'divider',
                borderRadius: `${radius.card}px`,
              }),
            }}
          >
            {heading(plan)}
            <Box
              component="dl"
              sx={{
                m: 0,
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
              }}
            >
              {rows.map((row) => (
                <div key={row[0]}>
                  <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
                    {row[0]}
                  </Box>
                  <Box
                    component="dd"
                    sx={{
                      m: 0,
                      fontWeight: main.includes(row[0]) ? 700 : undefined,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {value(row, plan)}
                  </Box>
                </div>
              ))}
            </Box>
          </Box>
        ))
      ) : (
        <Table size="small" aria-label="Plans" sx={{ tableLayout: 'fixed' }}>
          <TableHead>
            <TableRow>
              <TableCell component="td" />
              {plans.map((plan) => (
                <TableCell key={plan.letter} scope="col" sx={{ verticalAlign: 'top' }}>
                  {heading(plan)}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row[0]}
                sx={
                  main.includes(row[0]) ? { '& > *': { fontWeight: 700 }, bgcolor: 'st.selected' } : undefined
                }
              >
                <TableCell component="th" scope="row">
                  {row[0]}
                </TableCell>
                {plans.map((plan) => (
                  <TableCell key={plan.letter} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {value(row, plan)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Button
        size="small"
        variant="outlined"
        onClick={() => setCommissionShown(!commissionShown)}
        sx={{ alignSelf: 'flex-start' }}
      >
        {commissionShown ? 'Hide commission' : 'Show commission'}
      </Button>
    </FormSection>
  )
}
