import HideIcon from '@mui/icons-material/VisibilityOffOutlined'
import ShowIcon from '@mui/icons-material/VisibilityOutlined'
import AttachMoney from '@mui/icons-material/AttachMoney'
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlineOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import type { Theme } from '@mui/material/styles'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { CreditCheck, PlanChoice, ProposalPlan, SystemChoices } from '../../api/types'
import { ActionsMenu, ListRow, RowList, StatusChip, type MenuAction } from '../../components/data'
import { SelectField } from '../../components/form'
import { formatCurrency, formatNumber } from '../../lib/format'
import { layout, radius, size, textStyle } from '../../theme'
import { headerSpaceVar } from '../accounts/stickyHeader'
import { ProposalSection } from './ProposalSection'
import { canAddPlan, canRemovePlan, planBefore, planLetters, planTitle } from './savedProposal'

type Row = [label: string, value: (plan: ProposalPlan) => string]
type AboutRow = [label: string, cell: (plan: ProposalPlan) => ReactNode]
const percent = (n: number | null) => (n === null ? '--' : `${n}%`)

/** The live portal's rows, with its names and in its order, in smaller groups. */
const groups: [title: string, rows: Row[]][] = [
  [
    'Cost',
    [
      ['System Cost', (p) => formatCurrency(p.systemCost)],
      ['Promotional Discount', (p) => formatCurrency(p.promotionalDiscount)],
      ['System Gross Cost', (p) => formatCurrency(p.grossCost)],
      ['Price Per Watt', (p) => formatCurrency(p.pricePerWatt)],
      ['kWh Cost', (p) => (p.kwhCost === null ? '--' : `$${p.kwhCost.toFixed(3)}`)],
    ],
  ],
  [
    'Payment',
    [
      ['Initial Investment', (p) => formatCurrency(p.initialInvestment)],
      ['Amount Financed', (p) => formatCurrency(p.amountFinanced)],
      ['Monthly Payment', (p) => formatCurrency(p.monthlyPayment)],
      ['Monthly Payment (ITC Unpaid)', (p) => formatCurrency(p.monthlyPaymentItcUnpaid)],
      ['Term (Months)', (p) => formatNumber(p.termMonths)],
      ['APR (%)', (p) => percent(p.apr)],
    ],
  ],
  [
    'Incentives',
    [
      ['All Incentives', (p) => formatCurrency(p.incentives)],
      ['Rebate', (p) => formatCurrency(p.rebate)],
      ['Allowance', (p) => formatCurrency(p.allowance)],
    ],
  ],
  [
    'Net Cost',
    [
      ['Commission', (p) => formatCurrency(p.commission)],
      ['Special Disc', (p) => formatCurrency(p.specialDiscount)],
      ['System Net Cost', (p) => formatCurrency(p.netCost)],
    ],
  ],
]
/** The figures most customers choose by. */
const main = ['Monthly Payment', 'System Net Cost']
/** Nothing there, so it steps back and the real figures stand out. */
const isNothing = (value: string) => value === '--' || value === '$0.00'

/** Whether a row has gone behind the plans' names, which stay in view. */
function useScrolledPast() {
  const names = useRef<HTMLTableRowElement>(null)
  const row = useRef<HTMLTableRowElement>(null)
  const [past, setPast] = useState(false)
  useEffect(() => {
    const check = () => {
      const [cell, last] = [names.current?.cells[0], row.current]
      setPast(
        Boolean(cell && last) && last!.getBoundingClientRect().bottom < cell!.getBoundingClientRect().bottom,
      )
    }
    check()
    // The page scrolls inside its own box, so its scrolling is caught on the way down.
    document.addEventListener('scroll', check, { capture: true, passive: true })
    window.addEventListener('resize', check)
    return () => {
      document.removeEventListener('scroll', check, { capture: true })
      window.removeEventListener('resize', check)
    }
  }, [])
  return { names, row, past }
}

/** Right under the proposal's card where that stays at the top, or else at the very top. Up through the page's padding. */
const pinnedTop = (theme: Theme) => `calc(var(${headerSpaceVar}, 0px) - ${theme.spacing(3)})`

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
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
  },
  // The plans' names stay in view, under the proposal's card, while the figures scroll.
  '& thead > tr > *': {
    position: 'sticky',
    top: pinnedTop,
    zIndex: 1,
    bgcolor: 'background.paper',
  },
  // The line goes under the details that come with the names then.
  '& thead .pinned.pinned > *': { borderBottomColor: 'transparent' },
  // An empty place, for a plan that was taken off.
  '& .empty.empty': { borderStyle: 'dashed', borderColor: 'st.accentLine' },
  '& th.empty.empty': { borderBottom: 0 },
  '& td.empty.empty': {
    borderBottom: '1px dashed',
    borderBottomColor: 'st.accentLine',
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    verticalAlign: 'top',
    p: 0.5,
  },
  '& tbody tr:last-child td': {
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
  },
  // The figures come in groups: a title with a line under it, then its rows without lines.
  '& tbody th': { color: 'text.secondary' },
  '& .group > *': { pt: 2, pb: 0.75, verticalAlign: 'bottom' },
  '& tbody .group > th': { color: 'text.primary', typography: 'subtitle2' },
  '& .group ~ tr:not(.group) > *': { borderBottom: 0, py: 0.5 },
  '& tbody .main.main.main > *': { bgcolor: 'st.selected', py: 1 },
  '& tbody .main.main > th': { color: 'text.primary', fontWeight: 600 },
  '& tbody tr:last-child.main.main > td': { borderBottom: 1, borderColor: 'divider' },
  // Stays inside the outline when the columns are narrow.
  '& tbody .MuiButton-root:not(.add)': {
    px: { xs: 1, [`@${layout.proposalThreeColumns}`]: 1.5 },
    minWidth: 0,
    whiteSpace: 'normal',
    textAlign: 'left',
  },
} as const

const toOptions = (names: string[]) => names.map((name) => ({ value: name, label: name }))
const withCurrent = (names: string[], current: string) =>
  names.includes(current) ? names : [current, ...names]

interface PlanPickerProps {
  plan: ProposalPlan
  choices: SystemChoices['plans']
  disabled: boolean
  onPick: (choice: PlanChoice) => void
}

// The columns are narrow, so a long name wraps instead of being cut off.
const wrappingSelect = {
  '& .MuiInputBase-root': { height: 'auto', minHeight: size.input },
  '& .MuiSelect-select.MuiInputBase-input': {
    typography: 'body2',
    whiteSpace: 'normal',
    height: 'auto',
    // Over the library's own, which leaves more room for the arrow.
    pl: '6px !important',
    pr: '20px !important',
    py: 1,
  },
  '& .MuiSelect-icon': { right: 0 },
} as const

/** One list in the table, where the row says what it is. Another lender starts on its first plan. */
function PlanCell({ plan, choices, disabled, onPick, part }: PlanPickerProps & { part: 'company' | 'name' }) {
  const { letter, company } = plan
  const options =
    part === 'company'
      ? withCurrent(Object.keys(choices), company)
      : withCurrent(choices[company] ?? [], plan.name)
  return (
    <TextField
      select
      fullWidth
      hiddenLabel
      value={plan[part]}
      disabled={disabled}
      onChange={({ target: { value } }) =>
        onPick(part === 'company' ? { company: value, name: choices[value][0] } : { company, name: value })
      }
      slotProps={{
        htmlInput: { 'aria-label': `${part === 'company' ? 'Plan Type' : 'Plan Name'} for Plan ${letter}` },
      }}
      // Nearly up to the outline, so "Dividend" fits on a small laptop.
      sx={{ ...wrappingSelect, mx: -0.5, width: (theme) => `calc(100% + ${theme.spacing(1)})` }}
    >
      {options.map((option) => (
        <MenuItem key={option} value={option}>
          {option}
        </MenuItem>
      ))}
    </TextField>
  )
}

/** Both lists, with their names, on a phone's card. */
function PlanPicker(props: PlanPickerProps) {
  const { plan, choices, disabled, onPick } = props
  const { company, name } = plan
  return (
    <Box
      role="group"
      aria-label={`Type and name for Plan ${plan.letter}`}
      sx={{
        width: '100%',
        maxWidth: layout.planPickerWidth,
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: 1,
        ...wrappingSelect,
      }}
    >
      <SelectField
        label="Plan Type"
        // One that is no longer on offer stays until another is picked.
        options={toOptions(withCurrent(Object.keys(choices), company))}
        value={company}
        onChange={(next) => onPick({ company: next, name: choices[next][0] })}
        disabled={disabled}
      />
      <SelectField
        label="Plan Name"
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
  actionsFor: (plan: ProposalPlan) => MenuAction[]
  /** Opens what the customer sees. Left out once the proposal is canceled. */
  onView?: (plan: ProposalPlan) => void
  /** Plan A's, once there is one. */
  credit: CreditCheck | null
  /** Left out when the plans can't change. */
  editing?: {
    onAdd: (letter: string) => void
    onRemove: (plan: ProposalPlan) => void
    /** Taken off, and remembered for when they are added back. */
    removed: ProposalPlan[]
    /** B, C and D at once. They are remembered too. */
    onHideAll: () => void
    onShowAll: () => void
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

const GroupTitle = ({ children }: { children: ReactNode }) => (
  <Typography variant="subtitle2" component="p">
    {children}
  </Typography>
)

function Figure({ value, main: isMain = false }: { value: string; main?: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        fontWeight: isMain ? 600 : 500,
        typography: isMain ? 'subtitle1' : undefined,
        ...(isNothing(value) && { fontWeight: 400, color: 'text.secondary' }),
      }}
    >
      {value}
    </Box>
  )
}

/** The empty place of a plan that was taken off. It says what comes back. */
function EmptySlot(props: {
  letter: string
  was?: ProposalPlan
  /** Another plan has to come back first. */
  waitsFor?: string
  autoFocus: boolean
  onAdd: () => void
}) {
  const { letter, was, waitsFor, autoFocus, onAdd } = props
  const detailId = useId()
  const detail = waitsFor ? `Add Plan ${waitsFor} first` : was && `${was.company}: ${was.name}`
  return (
    <Button
      className="add"
      fullWidth
      disabled={Boolean(waitsFor)}
      autoFocus={autoFocus}
      aria-label={`Add Plan ${letter}`}
      aria-describedby={detail && detailId}
      onClick={onAdd}
      sx={{ flexDirection: 'column', gap: 0.5, px: 1, py: 2, whiteSpace: 'normal' }}
    >
      <AddCircleOutlineIcon />
      Add Plan {letter}
      {detail && (
        <Typography
          id={detailId}
          component="span"
          variant="body2"
          color={waitsFor ? 'inherit' : 'textSecondary'}
        >
          {detail}
        </Typography>
      )}
    </Button>
  )
}

/** Ways to pay, side by side. Phones get a card per plan, and a lone accepted plan is a list. */
export function PlansSection({
  plans,
  actionsFor,
  onView,
  credit,
  editing,
  commissionShown,
  onShowCommission,
}: PlansSectionProps) {
  const narrow = useMediaQuery((theme: Theme) => theme.breakpoints.down(layout.planColumns))
  const accepted = plans.length === 1 && plans[0].status === 'Accepted'
  const figure = ([label, get]: Row, plan: ProposalPlan) => (
    <Figure
      value={label === 'Commission' && !commissionShown ? '*****' : get(plan)}
      main={main.includes(label)}
    />
  )
  const { names, row: nameRow, past } = useScrolledPast()
  const commissionLabel = commissionShown ? 'Hide Commission' : 'Show Commission'
  const rowLabel = ([label]: Row) =>
    label === 'Commission' ? (
      <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, my: -0.25 }}>
        {label}
        <IconButton
          size="small"
          aria-label={commissionLabel}
          onClick={() => onShowCommission(!commissionShown)}
          sx={{ p: 0.25 }}
        >
          {commissionShown ? <HideIcon fontSize="small" /> : <ShowIcon fontSize="small" />}
        </IconButton>
      </Box>
    ) : (
      label
    )
  /** In the plans' order. A letter without a plan is an empty place. */
  const columns = (editing ? planLetters : plans.map((p) => p.letter)).map((letter) => ({
    letter,
    plan: plans.find((p) => p.letter === letter),
  }))
  // The button that was clicked goes away, so the one that takes its place gets the focus.
  const [clicked, setClicked] = useState('')

  const slot = (letter: string) =>
    editing && (
      <EmptySlot
        letter={letter}
        was={editing.removed.find((p) => p.letter === letter)}
        waitsFor={canAddPlan(letter, plans) ? undefined : planBefore(letter)}
        autoFocus={clicked === letter}
        onAdd={() => {
          if (editing.busy) return
          setClicked(letter)
          editing.onAdd(letter)
        }}
      />
    )
  const removeButton = (plan: ProposalPlan) => {
    if (!editing || plan.letter === 'A') return null
    const off = !canRemovePlan(plan)
    return (
      <Tooltip title={off ? "A shared plan can't be removed" : ''}>
        <span>
          <IconButton
            size="small"
            aria-label={`Remove Plan ${plan.letter}`}
            disabled={off}
            autoFocus={clicked === plan.letter}
            onClick={() => {
              if (editing.busy) return
              setClicked(plan.letter)
              editing.onRemove(plan)
            }}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
    )
  }
  const name = (letter: string, there = true) => (
    <Typography variant="h3" component="p" color={there ? 'textPrimary' : 'textSecondary'}>
      Plan {letter}
    </Typography>
  )
  const chip = (plan: ProposalPlan) => (
    <StatusChip label={plan.status} tone={plan.status === 'Not Sent' ? 'neutral' : undefined} />
  )
  const buttons = (plan: ProposalPlan) => (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
      {onView && (
        <Button
          size="small"
          variant="outlined"
          aria-label={`View Plan ${plan.letter}`}
          onClick={() => onView(plan)}
        >
          View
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
  )
  /** What a plan is, over its figures. */
  const picker = (part: 'company' | 'name') => (plan: ProposalPlan) =>
    editing?.choices ? (
      <PlanCell
        plan={plan}
        part={part}
        choices={editing.choices}
        disabled={editing.busy}
        onPick={(choice) => editing.onPick(plan.letter, choice)}
      />
    ) : (
      plan[part]
    )
  const statuses: AboutRow[] = [
    ['Plan Status', chip],
    [
      'Credit Status',
      // Another company's loan needs its own check.
      (plan) =>
        credit && plan.letter === 'A' && plan.company === credit.company ? (
          <StatusChip label={credit.status} />
        ) : (
          <Figure value="--" />
        ),
    ],
  ]
  const about: AboutRow[] = [
    ['Plan Type', picker('company')],
    ['Plan Name', picker('name')],
    ...statuses,
    ...(onView || plans.some((plan) => actionsFor(plan).length)
      ? [['Proposal', buttons] as [string, typeof buttons]]
      : []),
  ]

  // With a title row for each group, and one for these.
  const rowCount = about.length + 1 + groups.reduce((sum, [, rows]) => sum + rows.length + 1, 0)

  /** On a phone's card, and over a lone plan. */
  const heading = (plan: ProposalPlan) => (
    <>
      <Box
        sx={{
          display: 'flex',
          width: '100%',
          justifyContent: 'space-between',
          // On a phone the plan's name stays in view while its card scrolls.
          ...(narrow && {
            position: 'sticky',
            top: pinnedTop,
            zIndex: 1,
            bgcolor: 'background.paper',
            py: 0.5,
          }),
        }}
      >
        <Box>
          {name(plan.letter)}
          {!editing?.choices && (
            <Typography variant="body2" color="textSecondary">
              {plan.company}
              <br />
              {plan.name}
            </Typography>
          )}
        </Box>
        {removeButton(plan)}
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.5 }}>
        {editing?.choices && (
          <PlanPicker
            plan={plan}
            choices={editing.choices}
            disabled={editing.busy}
            onPick={(choice) => editing.onPick(plan.letter, choice)}
          />
        )}
        <Box
          component="dl"
          sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto auto', columnGap: 2, rowGap: 0.75 }}
        >
          {statuses.map(([label, cell]) => (
            <Fragment key={label}>
              <Typography component="dt" variant="body2" color="textSecondary">
                {label}
              </Typography>
              <Box component="dd" sx={{ m: 0 }}>
                {cell(plan)}
              </Box>
            </Fragment>
          ))}
        </Box>
        {buttons(plan)}
      </Box>
    </>
  )

  return (
    <ProposalSection
      title={accepted ? 'Accepted plan' : 'Plans'}
      description={
        accepted
          ? undefined
          : 'Only Plan A includes Credit Checks. For best results, use this plan to finalize all proposals.'
      }
      action={
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {/* It says nothing about what it shows: the customer may be looking on. */}
          <Button
            size="small"
            variant="outlined"
            aria-label={commissionLabel}
            endIcon={<AttachMoney />}
            onClick={() => onShowCommission(!commissionShown)}
            sx={{ '& .MuiButton-endIcon': { ml: 0 } }}
          >
            {commissionShown ? 'Hide' : 'Show'}
          </Button>
          {editing && (editing.removed.length > 0 || plans.some(canRemovePlan)) && (
            <Button
              size="small"
              variant="outlined"
              disabled={editing.busy}
              onClick={editing.removed.length ? editing.onShowAll : editing.onHideAll}
            >
              {editing.removed.length ? 'Show All Plans' : 'Hide All Plans'}
            </Button>
          )}
        </Box>
      }
    >
      {columns.length === 1 ? (
        <Box role="group" aria-label={`Plan ${plans[0].letter}`} sx={{ display: 'grid', gap: 2 }}>
          {heading(plans[0])}
          {groups.map(([title, rows]) => (
            <Box key={title} sx={{ display: 'grid', gap: 0.5 }}>
              <GroupTitle>{title}</GroupTitle>
              <RowList label={title}>
                {rows.map((row) => (
                  <ListRow key={row[0]} compact detail={rowLabel(row)} end={figure(row, plans[0])} />
                ))}
              </RowList>
            </Box>
          ))}
        </Box>
      ) : narrow ? (
        columns.map(({ letter, plan }) =>
          !plan ? (
            <Box
              key={letter}
              sx={{ border: '1px dashed', borderColor: 'st.accentLine', borderRadius: `${radius.card}px` }}
            >
              {slot(letter)}
            </Box>
          ) : (
            <Box
              key={plan.letter}
              role="group"
              aria-label={`Plan ${plan.letter}`}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                p: 2,
                border: 1,
                borderColor: 'divider',
                borderRadius: `${radius.card}px`,
              }}
            >
              {heading(plan)}
              {groups.map(([title, rows]) => (
                <Box
                  key={title}
                  sx={{ display: 'grid', gap: 1, borderTop: 1, borderColor: 'divider', pt: 1.5 }}
                >
                  <GroupTitle>{title}</GroupTitle>
                  <Box
                    component="dl"
                    sx={{
                      m: 0,
                      display: 'grid',
                      gap: 1.5,
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    }}
                  >
                    {rows.map((row) => (
                      <div key={row[0]}>
                        <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
                          {rowLabel(row)}
                        </Box>
                        <Box component="dd" sx={{ m: 0 }}>
                          {figure(row, plan)}
                        </Box>
                      </div>
                    ))}
                  </Box>
                </Box>
              ))}
            </Box>
          ),
        )
      ) : (
        // The columns go by the card's width, not the window's.
        <Box sx={{ containerType: 'inline-size' }}>
          <Table size="small" aria-label="Plans" sx={outlinedColumns}>
            <TableHead>
              <TableRow ref={names} className={past ? 'pinned' : undefined}>
                <TableCell component="td">
                  {/* Which plan is which, once the lists that say so are out of sight. */}
                  {past && (
                    <Box
                      aria-hidden
                      sx={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        // As wide as the table: every column is as wide as this one.
                        width: (theme) =>
                          `calc(${columns.length + 1}00% + ${theme.spacing(1.5 * columns.length)})`,
                        display: 'grid',
                        gridTemplateColumns: `repeat(${columns.length + 1}, minmax(0, 1fr))`,
                        columnGap: 1.5,
                        bgcolor: 'background.paper',
                        ...textStyle.small,
                      }}
                    >
                      <Box sx={{ borderBottom: 1, borderColor: 'divider' }} />
                      {columns.map(({ letter, plan }) => (
                        <Box
                          key={letter}
                          sx={{
                            px: { xs: 1, [`@${layout.proposalThreeColumns}`]: 2 },
                            pb: 1,
                            border: 1,
                            borderTop: 0,
                            borderColor: plan ? 'divider' : 'st.accentLine',
                            borderStyle: plan ? 'solid' : 'dashed',
                            borderBottom: plan ? undefined : 0,
                            color: 'text.secondary',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {plan && planTitle(plan)}
                        </Box>
                      ))}
                    </Box>
                  )}
                </TableCell>
                {columns.map(({ letter, plan }) => (
                  <TableCell key={letter} scope="col" className={plan ? undefined : 'empty'}>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        minHeight: size.controlSmall,
                      }}
                    >
                      {name(letter, Boolean(plan))}
                      {plan && removeButton(plan)}
                    </Box>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow className="group">
                <TableCell component="th" scope="row">
                  Plan
                </TableCell>
                {columns.map(({ letter, plan }) =>
                  plan ? (
                    <TableCell key={letter} />
                  ) : (
                    // One cell all the way down.
                    <TableCell key={letter} className="empty" rowSpan={rowCount}>
                      {slot(letter)}
                    </TableCell>
                  ),
                )}
              </TableRow>
              {about.map(([label, cell]) => (
                <TableRow key={label} ref={label === 'Plan Name' ? nameRow : undefined}>
                  <TableCell component="th" scope="row">
                    {label}
                  </TableCell>
                  {plans.map((plan) => (
                    <TableCell key={plan.letter}>{cell(plan)}</TableCell>
                  ))}
                </TableRow>
              ))}
              {groups.map(([title, rows]) => (
                <Fragment key={title}>
                  <TableRow className="group">
                    <TableCell component="th" scope="row">
                      {title}
                    </TableCell>
                    {plans.map(({ letter }) => (
                      <TableCell key={letter} />
                    ))}
                  </TableRow>
                  {rows.map((row) => (
                    <TableRow key={row[0]} className={main.includes(row[0]) ? 'main' : undefined}>
                      <TableCell component="th" scope="row">
                        {rowLabel(row)}
                      </TableCell>
                      {plans.map((plan) => (
                        <TableCell key={plan.letter}>{figure(row, plan)}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
    </ProposalSection>
  )
}
