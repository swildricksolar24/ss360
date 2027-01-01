import HideIcon from '@mui/icons-material/VisibilityOffOutlined'
import ShowIcon from '@mui/icons-material/VisibilityOutlined'
import AttachMoney from '@mui/icons-material/AttachMoney'
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined'
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined'
import PaidOutlined from '@mui/icons-material/PaidOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import SavingsOutlined from '@mui/icons-material/SavingsOutlined'
import type { SvgIconComponent } from '@mui/icons-material'
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlineOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import { keyframes, type Theme } from '@mui/material/styles'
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
import { color, layout, radius, size, textStyle } from '../../theme'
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
/** Beside each section's name. */
const groupIcons: Record<string, SvgIconComponent> = {
  Plan: DescriptionOutlined,
  Cost: ReceiptLongOutlined,
  Payment: CalendarMonthOutlined,
  Incentives: SavingsOutlined,
  'Net Cost': PaidOutlined,
}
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
const pinnedTop = (theme: Theme) => `calc(var(${headerSpaceVar}, 0px) - ${theme.spacing(1.5)})`

/** A row's place in its section, and whether it's one to choose by. */
const rowClass = (label: string, i: number, count: number) =>
  label === 'System Net Cost'
    ? 'net'
    : [i === count - 1 && 'last', label === 'Monthly Payment' && 'main'].filter(Boolean).join(' ') ||
      undefined

const columnPadding = { xs: 1, [`@${layout.proposalThreeColumns}`]: 2 }

/** The solid green top of a plan, with its name. */
const planTop = { bgcolor: 'primary.main', color: 'primary.contrastText', px: columnPadding } as const
/** One that wasn't picked, beside the one that was. */
const otherTop = { bgcolor: 'st.selected', color: 'text.primary', px: columnPadding } as const
/** The same green at the bottom of a phone's card. */
const netCostBand = {
  gridColumn: '1 / -1',
  px: 1.5,
  py: 1,
  borderRadius: `${radius.control}px`,
  bgcolor: 'primary.main',
  color: 'primary.contrastText',
  '& dt': { color: 'inherit' },
} as const
const emptyTop = {
  px: columnPadding,
  borderLeft: '1px dashed',
  borderRight: '1px dashed',
  borderColor: 'st.accentLine',
} as const

/** Between the columns, in the theme's spacing. */
const columnGap = 0.75

/** The table goes by its own width, not the window's: small text, and normal text where there's room. */
const wide = `@container (min-width: ${layout.proposalThreeColumns}px)`

/**
 * Each plan is one white card from top to bottom, on the pale green around it: a solid green top with its
 * name and status, and its net cost in solid green at the bottom. A section's name is in the space between
 * two sections, on the thin line that goes on through the cards.
 */
const planCards = {
  tableLayout: 'fixed',
  borderCollapse: 'separate',
  borderSpacing: (theme: Theme) => `${theme.spacing(columnGap)} 0`,
  // Level with the title: the gap is also left at both ends.
  mx: -columnGap,
  width: (theme: Theme) => `calc(100% + ${theme.spacing(2 * columnGap)})`,
  // The plans' names stay in view, under the proposal's card, while the figures scroll. The color around the
  // cards is behind the rounded corners, so the figures don't show there.
  '& thead > tr > *': {
    position: 'sticky',
    top: pinnedTop,
    zIndex: 1,
    p: 0,
    border: 0,
    bgcolor: 'st.toolStrip',
    verticalAlign: 'top',
  },
  // Narrow columns only have room for the name and the button to remove it.
  [`@container (max-width: ${layout.planTiles - 1}px)`]: { '& thead .tile': { display: 'none' } },
  // The names it brings along lie over the other tops.
  '& thead > tr > td': { zIndex: 2 },
  '& tbody tr > *': {
    borderBottom: 0,
    py: 0.5,
    ...textStyle.tiny,
    fontWeight: 'fontWeightRegular',
    [wide]: { ...textStyle.small },
  },
  '& .figure-main': { ...textStyle.label, [wide]: { ...textStyle.sectionTitle } },
  '& tbody td.plan': {
    px: columnPadding,
    bgcolor: 'background.paper',
    borderLeft: 1,
    borderRight: 1,
    borderColor: 'st.accentLine',
  },
  // An empty place, for a plan that was taken off.
  '& td.empty.empty': {
    border: '1px dashed',
    borderTop: 0,
    borderColor: 'st.accentLine',
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    verticalAlign: 'top',
    p: 0.5,
  },
  '& tbody th': { color: 'text.secondary', px: 0 },
  // The space between two sections, with a thin line through its middle that starts at the name.
  '& tbody .group > *': { position: 'relative', p: 0, height: (theme: Theme) => theme.spacing(3) },
  '& tbody .group:not(:first-of-type) > .plan::before': {
    content: '""',
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    borderTop: 1,
    borderColor: 'st.accentLine',
  },
  '& tbody .last > *': { pb: 0.75 },
  // A row lights up under the pointer, to read it across the plans.
  '& tbody tr:not(.group):not(.net):hover > .plan': { bgcolor: 'st.hover' },
  '& tbody .main > th, & tbody .net > th': { color: 'text.primary', fontWeight: 600 },
  '& tbody .main.main > .plan': { color: 'secondary.main' },
  '& tbody .net.net > *': { py: 0.75 },
  '& tbody .net.net > .plan': {
    bgcolor: 'primary.main',
    color: 'primary.contrastText',
    borderColor: 'primary.main',
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
  },
  // One that wasn't picked ends in the same quiet color it starts with.
  '& tbody .net.net > .plan.other': {
    bgcolor: 'st.selected',
    color: 'text.primary',
    borderColor: 'st.accentLine',
  },
  // Stays inside the outline when the columns are narrow.
  '& tbody .MuiButton-root:not(.add)': {
    minHeight: size.controlSmall,
    fontSize: 'inherit',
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
      sx={{
        ...wrappingSelect,
        '& .MuiInputBase-root': { height: 'auto', minHeight: size.controlSmall },
        '& .MuiSelect-select.MuiInputBase-input': {
          ...wrappingSelect['& .MuiSelect-select.MuiInputBase-input'],
          typography: undefined,
          ...textStyle.tiny,
          fontWeight: 'fontWeightRegular',
          [wide]: { ...textStyle.small },
          py: 0.5,
        },
        mx: -0.5,
        width: (theme) => `calc(100% + ${theme.spacing(1)})`,
      }}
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
  /** Commission starts hidden, in case the customer is looking on. An accepted plan always has it. */
  commissionShown: boolean
  onShowCommission: (shown: boolean) => void
  /** Those that were there when another was accepted, to look back at. */
  others?: {
    plans: ProposalPlan[]
    /** All of them are in the table, not only the accepted one. The page makes room for it. */
    shown: boolean
    onShow: (shown: boolean) => void
  }
}

/** A section's name with its icon. */
function GroupName({ title }: { title: string }) {
  const Icon = groupIcons[title]
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1,
        color: 'secondary.main',
        whiteSpace: 'nowrap',
        ...textStyle.groupLabel,
      }}
    >
      <Icon fontSize="small" />
      {title}
    </Box>
  )
}

/** In the table, with a line that goes on through the cards. The first section has none: it's at the top. */
const GroupHeading = ({ title, line = true }: { title: string; line?: boolean }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
    <GroupName title={title} />
    {line && <Box sx={{ flex: 1, borderTop: 1, borderColor: 'st.accentLine' }} />}
  </Box>
)

/** The brand's orange, in both modes, with the plan's letter. An empty place has it in gray. */
const LetterTile = ({ letter, there }: { letter: string; there: boolean }) => (
  <Box
    component="span"
    className="tile"
    // The plan's name beside it says it already.
    aria-hidden
    sx={{
      width: (theme) => theme.spacing(2.5),
      height: (theme) => theme.spacing(2.5),
      flex: 'none',
      display: 'grid',
      placeItems: 'center',
      borderRadius: `${radius.control}px`,
      bgcolor: there ? color.brand.orange : 'st.pill',
      color: there ? 'st.onCallToAction' : 'text.secondary',
      ...textStyle.chip,
    }}
  >
    {letter}
  </Box>
)

const flash = keyframes`
  from { background-color: ${color.brand.orange}; }
`

/** Commission, until it is asked for. */
const hiddenFigure = '*****'

/** Flashes when it changes, so picking another plan shows which figures moved. */
function Figure({ value, main: isMain = false }: { value: string; main?: boolean }) {
  const [shown, setShown] = useState(value)
  const [changes, setChanges] = useState(0)
  if (value !== shown) {
    setShown(value)
    // Showing the commission is no change, and the customer may be looking on.
    if (![value, shown].includes(hiddenFigure)) setChanges(changes + 1)
  }
  return (
    <Box
      // A new one each time, so it flashes again.
      key={changes}
      component="span"
      className={isMain ? 'figure-main' : undefined}
      sx={{
        fontWeight: isMain ? 600 : 500,
        ...(isMain && textStyle.sectionTitle),
        ...(isNothing(value) && { fontWeight: 400, opacity: 0.75 }),
        ...(changes > 0 && {
          borderRadius: `${radius.control}px`,
          '@media (prefers-reduced-motion: no-preference)': { animation: `${flash} 900ms ease-out` },
        }),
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
      color="secondary"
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
  plans: current,
  others,
  actionsFor,
  onView,
  credit,
  editing,
  commissionShown,
  onShowCommission,
}: PlansSectionProps) {
  const narrow = useMediaQuery((theme: Theme) => theme.breakpoints.down(layout.planColumns))
  const accepted = current.length === 1 && current[0].status === 'Accepted'
  const plans =
    accepted && others?.shown
      ? [...current, ...others.plans].toSorted((a, b) => a.letter.localeCompare(b.letter))
      : current
  /** One the customer didn't pick, which steps back beside the one they did. */
  const passedOver = (plan: ProposalPlan) => accepted && plan.status !== 'Accepted'
  const topOf = (plan: ProposalPlan) => (passedOver(plan) ? otherTop : planTop)
  const showCommission = accepted || commissionShown
  const figure = ([label, get]: Row, plan: ProposalPlan) => (
    <Figure
      value={label === 'Commission' && !showCommission ? hiddenFigure : get(plan)}
      main={main.includes(label)}
    />
  )
  const { names, row: nameRow, past } = useScrolledPast()
  const commissionLabel = commissionShown ? 'Hide Commission' : 'Show Commission'
  const rowLabel = ([label]: Row) =>
    label === 'Commission' && !accepted ? (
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
            // On the solid green top.
            color="inherit"
            sx={{ p: 0.25, '&.Mui-disabled': { color: 'inherit', opacity: 0.5 } }}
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
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, whiteSpace: 'nowrap' }}>
      <LetterTile letter={letter} there={there} />
      <Typography variant="subtitle2" component="p" color={there ? 'inherit' : 'textSecondary'}>
        Plan {letter}
      </Typography>
    </Box>
  )
  const chip = (plan: ProposalPlan) => (
    <StatusChip
      label={passedOver(plan) ? 'Not Accepted' : plan.status}
      tone={passedOver(plan) || plan.status === 'Not Sent' ? 'neutral' : undefined}
    />
  )
  const buttons = (plan: ProposalPlan) => (
    // Both reach the column's edges, on one line where they fit.
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, '& > *': { flex: '1 1 auto' } }}>
      {onView && (
        <Button
          size="small"
          variant="outlined"
          aria-label={`View Plan ${plan.letter}`}
          onClick={() => onView(plan)}
          // The one to press most, so it stands out from Actions.
          sx={{ bgcolor: 'st.selected', borderColor: 'st.accentLine', color: 'secondary.main' }}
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
          }),
          ...topOf(plan),
          borderRadius: `${radius.control}px`,
          py: 1,
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            {name(plan.letter, !passedOver(plan))}
            {chip(plan)}
          </Box>
          {!editing?.choices && (
            <Typography variant="body2" sx={{ mt: 0.5 }}>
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
      title={accepted && !others?.shown ? 'Accepted Plan' : 'Plans'}
      tinted={columns.length > 1}
      description={
        accepted
          ? others?.shown && `Plan ${current[0].letter} was accepted. The others are here to look back at.`
          : 'Only Plan A includes Credit Checks. For best results, use this plan to finalize all proposals.'
      }
      action={
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {!accepted && (
            // It says nothing about what it shows: the customer may be looking on.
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
          )}
          {accepted && others && others.plans.length > 0 && (
            <Button size="small" variant="outlined" onClick={() => others.onShow(!others.shown)}>
              {others.shown ? 'Show Accepted Plan' : 'Show All Plans'}
            </Button>
          )}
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
        <Box role="group" aria-label={`Plan ${plans[0].letter}`} sx={{ display: 'grid', gap: 1.5 }}>
          {heading(plans[0])}
          {groups.map(([title, rows]) => (
            <Box key={title} sx={{ display: 'grid', gap: 0.5 }}>
              <GroupName title={title} />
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
                gap: 1.5,
                p: 1.5,
                border: 1,
                borderColor: 'st.accentLine',
                borderRadius: `${radius.card}px`,
                bgcolor: 'background.paper',
              }}
            >
              {heading(plan)}
              {groups.map(([title, rows]) => (
                <Box
                  key={title}
                  sx={{ display: 'grid', gap: 1.25, borderTop: 1, borderColor: 'st.accentLine', pt: 1.5 }}
                >
                  <GroupName title={title} />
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
                      <Box key={row[0]} sx={row[0] === 'System Net Cost' ? netCostBand : undefined}>
                        <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
                          {rowLabel(row)}
                        </Box>
                        <Box component="dd" sx={{ m: 0 }}>
                          {figure(row, plan)}
                        </Box>
                      </Box>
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
          <Table size="small" aria-label="Plans" sx={planCards}>
            <colgroup>
              <Box
                component="col"
                sx={{
                  width: layout.planLabels,
                  [wide]: {
                    width: layout.planLabelsWide,
                  },
                }}
              />
              {columns.map(({ letter }) => (
                <col key={letter} />
              ))}
            </colgroup>
            <TableHead>
              <TableRow ref={names}>
                <TableCell component="td">
                  {/* Which plan is which, once the lists that say so are out of sight. */}
                  {past && (
                    <Box
                      aria-hidden
                      sx={{
                        position: 'absolute',
                        // Over the statuses, so the names take up less of the screen.
                        top: size.controlSmall,
                        minHeight: size.planTop - size.controlSmall,
                        left: 0,
                        // As wide as the table.
                        width: '100cqw',
                        display: 'grid',
                        gridTemplateColumns: `${layout.planLabels}px repeat(${columns.length}, minmax(0, 1fr))`,
                        [wide]: {
                          gridTemplateColumns: `${layout.planLabelsWide}px repeat(${columns.length}, minmax(0, 1fr))`,
                        },
                        columnGap,
                        bgcolor: 'st.toolStrip',
                        ...textStyle.tiny,
                      }}
                    >
                      <span />
                      {columns.map(({ letter, plan }) => (
                        <Box
                          key={letter}
                          sx={{
                            ...(plan ? topOf(plan) : emptyTop),
                            pb: 0.75,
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
                  <TableCell key={letter} scope="col">
                    <Box
                      sx={{
                        ...(plan
                          ? topOf(plan)
                          : { ...emptyTop, borderTop: '1px dashed', borderTopColor: 'st.accentLine' }),
                        borderTopLeftRadius: radius.card,
                        borderTopRightRadius: radius.card,
                        height: size.planTop,
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          height: size.controlSmall,
                        }}
                      >
                        {name(letter, Boolean(plan && !passedOver(plan)))}
                        {plan && removeButton(plan)}
                      </Box>
                      {plan && chip(plan)}
                    </Box>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow className="group">
                <TableCell component="th" scope="rowgroup">
                  <GroupHeading title="Plan" line={false} />
                </TableCell>
                {columns.map(({ letter, plan }) =>
                  plan ? (
                    <TableCell key={letter} className="plan" />
                  ) : (
                    // One cell all the way down.
                    <TableCell key={letter} className="empty" rowSpan={rowCount}>
                      {slot(letter)}
                    </TableCell>
                  ),
                )}
              </TableRow>
              {about.map(([label, cell], i) => (
                <TableRow
                  key={label}
                  ref={label === 'Plan Name' ? nameRow : undefined}
                  className={rowClass(label, i, about.length)}
                >
                  <TableCell component="th" scope="row">
                    {label}
                  </TableCell>
                  {plans.map((plan) => (
                    <TableCell key={plan.letter} className="plan">
                      {cell(plan)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
              {groups.map(([title, rows]) => (
                <Fragment key={title}>
                  <TableRow className="group">
                    <TableCell component="th" scope="rowgroup">
                      <GroupHeading title={title} />
                    </TableCell>
                    {plans.map(({ letter }) => (
                      <TableCell key={letter} className="plan" />
                    ))}
                  </TableRow>
                  {rows.map((row, i) => (
                    <TableRow key={row[0]} className={rowClass(row[0], i, rows.length)}>
                      <TableCell component="th" scope="row">
                        {rowLabel(row)}
                      </TableCell>
                      {plans.map((plan) => (
                        <TableCell key={plan.letter} className={passedOver(plan) ? 'plan other' : 'plan'}>
                          {figure(row, plan)}
                        </TableCell>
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
