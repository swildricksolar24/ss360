import Box from '@mui/material/Box'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import type { Theme } from '@mui/material/styles'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { PlanChoice, ProposalPlan, SystemChoices } from '../../api/types'
import { ActionsMenu, ListRow, RowList, StatusChip } from '../../components/data'
import { SelectField } from '../../components/form'
import { formatCurrency, formatNumber } from '../../lib/format'
import { layout, radius, size, textStyle } from '../../theme'
import { ProposalSection } from './ProposalSection'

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

/** An outline around each plan's column, with a gap between them. The first column is the rows' labels. */
const outlinedColumns = {
  tableLayout: 'fixed',
  borderCollapse: 'separate',
  borderSpacing: (theme: Theme) => `${theme.spacing(1.5)} 0`,
  // Level with the title: the gap is also left at both ends.
  mx: -1.5,
  width: (theme: Theme) => `calc(100% + ${theme.spacing(3)})`,
  '& thead th, & tbody td': {
    px: { xs: 1, [`@${layout.proposalThreeColumns}`]: 2 },
    borderLeft: 1,
    borderRight: 1,
    borderColor: 'divider',
  },
  '& thead th': {
    borderTop: 1,
    borderColor: 'divider',
    pt: 1.5,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
  },
  '& tbody tr:last-child td': {
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
  },
  '& tbody tr:last-child th': { borderBottom: 0 },
  // Stays inside the outline when the columns are narrow.
  '& thead .MuiButton-root': {
    px: { xs: 1, [`@${layout.proposalThreeColumns}`]: 1.5 },
    minWidth: 0,
    whiteSpace: 'normal',
    textAlign: 'left',
  },
} as const

const toOptions = (names: string[]) => names.map((name) => ({ value: name, label: name }))
const withCurrent = (names: string[], current: string) =>
  names.includes(current) ? names : [current, ...names]

/** The lender and its plan, right in the plan's column. Another lender starts on its first plan. */
function PlanPicker(props: {
  plan: ProposalPlan
  choices: SystemChoices['plans']
  disabled: boolean
  onPick: (choice: PlanChoice) => void
}) {
  const { plan, choices, disabled, onPick } = props
  const { company, name } = plan
  return (
    <Box
      role="group"
      aria-label={`Company and plan for Plan ${plan.letter}`}
      sx={{
        width: '100%',
        maxWidth: layout.planPickerWidth,
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: 1,
        // The columns are narrow, so a long name wraps instead of being cut off.
        '& .MuiInputBase-root': { height: 'auto', minHeight: size.input },
        '& .MuiSelect-select.MuiInputBase-input': {
          typography: 'body2',
          whiteSpace: 'normal',
          height: 'auto',
          pl: 1,
          pr: 3.5,
          py: 1,
        },
        '& .MuiSelect-icon': { right: 4 },
      }}
    >
      <SelectField
        label="Company"
        // One that is no longer on offer stays until another is picked.
        options={toOptions(withCurrent(Object.keys(choices), company))}
        value={company}
        onChange={(next) => onPick({ company: next, name: choices[next][0] })}
        disabled={disabled}
      />
      <SelectField
        label="Plan"
        options={toOptions(withCurrent(choices[company] ?? [], name))}
        value={name}
        onChange={(next) => onPick({ company, name: next })}
        disabled={disabled}
      />
    </Box>
  )
}

export interface PlansSectionProps {
  plans: ProposalPlan[]
  /** What can be done with a plan. None once the proposal is closed. */
  actionsFor: (plan: ProposalPlan) => { label: string; onSelect: () => void }[]
  /** Opens what the customer sees. Left out once the proposal is canceled. */
  onView?: (plan: ProposalPlan) => void
  /** Left out when the plans can't change. */
  editing?: {
    onAdd: (letter: string) => void
    onRemove: (plan: ProposalPlan) => void
    onGenerate: () => void
    /** The companies and their plans. Left out until they are loaded. */
    choices?: SystemChoices['plans']
    /** Puts another plan in a column, and works out its figures again. */
    onPick: (letter: string, choice: PlanChoice) => void
    /** One is being worked out. */
    busy: boolean
  }
  /** Commission starts hidden, in case the customer is looking on. */
  commissionShown: boolean
  onShowCommission: (shown: boolean) => void
}

/** Ways to pay, side by side. Phones get a card per plan, and a lone accepted plan is a list. */
export function PlansSection({
  plans,
  actionsFor,
  onView,
  editing,
  commissionShown,
  onShowCommission,
}: PlansSectionProps) {
  const narrow = useMediaQuery((theme: Theme) => theme.breakpoints.down(layout.planColumns))
  const accepted = plans.length === 1 && plans[0].status === 'Accepted'
  const value = ([label, get]: Row, plan: ProposalPlan) =>
    label === 'Commission' && !commissionShown ? '*****' : get(plan)
  const free = ['A', 'B', 'C', 'D'].find((letter) => !plans.some((p) => p.letter === letter))

  const heading = (plan: ProposalPlan) => (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: plans.length > 1 ? 1 : 2,
        flexDirection: plans.length > 1 ? 'column' : 'row',
        flexWrap: 'wrap',
        position: 'relative',
      }}
    >
      <Box sx={{ pr: 4 }}>
        <Typography variant="h3" component="p" color="textPrimary">
          Plan {plan.letter}
        </Typography>
        {!editing?.choices && (
          <Typography variant="body2" color="textSecondary">
            {plan.company}
            <br />
            {plan.name}
          </Typography>
        )}
      </Box>
      {editing?.choices && (
        <PlanPicker
          plan={plan}
          choices={editing.choices}
          disabled={editing.busy}
          onPick={(choice) => editing.onPick(plan.letter, choice)}
        />
      )}
      <StatusChip label={plan.status} tone={plan.status === 'Not Sent' ? 'neutral' : undefined} />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {onView && (
          <Button
            size="small"
            variant="outlined"
            aria-label={`View Proposal for Plan ${plan.letter}`}
            onClick={() => onView(plan)}
          >
            View Proposal
          </Button>
        )}
        {actionsFor(plan).length > 0 && (
          <ActionsMenu
            size="small"
            label="Actions"
            fullLabel={`Actions for Plan ${plan.letter}`}
            actions={actionsFor(plan)}
          />
        )}
      </Box>
      {/* Plan A stays: it's the one with credit checks. */}
      {editing && plan.letter !== 'A' && (
        <IconButton
          size="small"
          aria-label={`Remove Plan ${plan.letter}`}
          onClick={() => editing.onRemove(plan)}
          sx={{ position: 'absolute', top: -4, right: -4 }}
        >
          <DeleteOutlineIcon fontSize="small" />
        </IconButton>
      )}
    </Box>
  )

  return (
    <ProposalSection
      title={accepted ? 'Accepted plan' : 'Plans'}
      description={
        accepted
          ? undefined
          : 'Only Plan A includes Credit Checks. For best results, use this plan to finalize all proposals.'
      }
    >
      {plans.length === 1 ? (
        <Box role="group" aria-label={`Plan ${plans[0].letter}`} sx={{ display: 'grid', gap: 2 }}>
          {heading(plans[0])}
          <RowList label={`Plan ${plans[0].letter} figures`}>
            {rows.map((row) => (
              <ListRow
                key={row[0]}
                compact
                detail={row[0]}
                end={
                  <Box
                    component="span"
                    sx={{
                      fontWeight: main.includes(row[0]) ? 600 : undefined,
                    }}
                  >
                    {value(row, plans[0])}
                  </Box>
                }
              />
            ))}
          </RowList>
        </Box>
      ) : narrow ? (
        plans.map((plan) => (
          <Box
            key={plan.letter}
            role="group"
            aria-label={`Plan ${plan.letter}`}
            sx={{
              display: 'grid',
              gap: 2,
              p: 2,
              border: 1,
              borderColor: 'divider',
              borderRadius: `${radius.card}px`,
            }}
          >
            {heading(plan)}
            <Box
              component="dl"
              sx={{
                m: 0,
                display: 'grid',
                gap: 2,
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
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
                      fontWeight: main.includes(row[0]) ? 600 : undefined,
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
        // The columns go by the card's width, not the window's.
        <Box sx={{ containerType: 'inline-size' }}>
          <Table size="small" aria-label="Plans" sx={outlinedColumns}>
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
                    main.includes(row[0])
                      ? { '& > *': { fontWeight: 600 }, bgcolor: 'st.selected' }
                      : undefined
                  }
                >
                  <TableCell component="th" scope="row">
                    {row[0]}
                  </TableCell>
                  {plans.map((plan) => (
                    <TableCell key={plan.letter}>{value(row, plan)}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {editing && free && (
          <Button size="small" variant="outlined" onClick={() => editing.onAdd(free)}>
            Add Plan {free}
          </Button>
        )}
        {editing && (
          <Button size="small" variant="outlined" onClick={editing.onGenerate}>
            Generate Plans
          </Button>
        )}
        <Button size="small" variant="outlined" onClick={() => onShowCommission(!commissionShown)}>
          {commissionShown ? 'Hide Commission' : 'Show Commission'}
        </Button>
      </Box>
    </ProposalSection>
  )
}
