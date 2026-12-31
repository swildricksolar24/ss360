import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Switch from '@mui/material/Switch'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import type { Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useId, useState, type ReactNode } from 'react'
import { InfoTip } from '../../components/data'
import { FieldGrid, FormDialog, FormSection, TextField, useFormSending } from '../../components/form'
import { formatCurrency, formatNumber } from '../../lib/format'
import { parseNumber } from '../../lib/parseNumber'
import { radius, size, textStyle } from '../../theme'
import { amountError, type ProposalForm } from './newProposal'
import type { ProposalTotals } from './proposalTotals'

type Commission = Pick<ProposalForm, 'perWatt' | 'lumpSum'>

export interface CommissionDialogProps {
  /** Only one of the two is kept: the one that was typed. The other is worked out from it. */
  value: Commission
  totals: Pick<ProposalTotals, 'baseCost' | 'extraCost' | 'kw'>
  /** An add-on has no panels, so nothing in it goes per watt. */
  hasSystem: boolean
  /**
   * Whether costs show on the page and in Your Build. In here they always do, unless the dealer hides them
   * for good: then this is left out.
   */
  costs?: { shown: boolean; onShow: (shown: boolean) => void }
  /** Above the fields, e.g. what a change does to the plans. */
  note?: ReactNode
  /** The window stays open with an error if this fails. Left out when the commission can only be read. */
  onSave?: (commission: Commission) => unknown
  onClose: () => void
}

const title = 'Commission'
const description = 'Only you can see this.'
const plain = (n: number, digits: number) => String(Number(n.toFixed(digits)))

/** What was typed, as one amount. A proposal from before could have both, which were added up. */
function startWith({ perWatt, lumpSum }: Commission, watts: number) {
  if (perWatt && lumpSum)
    return {
      field: 'lumpSum' as const,
      text: plain((parseNumber(perWatt) || 0) * watts + (parseNumber(lumpSum) || 0), 2),
    }
  return perWatt ? { field: 'perWatt' as const, text: perWatt } : { field: 'lumpSum' as const, text: lumpSum }
}

/**
 * The commission and what it does to the price, off the page so a customer looking on doesn't see it.
 * Opens from the dollar sign at the top of Your Build. As on live, typing the commission per watt works
 * out the lump sum, and the other way around.
 */
export function CommissionDialog(props: CommissionDialogProps) {
  const { value, totals, hasSystem, costs, note, onSave, onClose } = props
  const watts = totals.kw * 1000
  const [start] = useState(() => startWith(value, watts))
  const [typed, setTyped] = useState(start)
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()
  const phone = usePhone()

  const amount = parseNumber(typed.text) || 0
  const commission = typed.field === 'perWatt' ? amount * watts : amount
  const error = tried ? amountError(typed.text) : undefined
  const shown = (field: 'perWatt' | 'lumpSum') => {
    if (field === typed.field) return typed.text
    if (!commission) return ''
    if (field === 'lumpSum') return plain(commission, 2)
    return plain(commission / watts, 4)
  }
  const field = (name: 'perWatt' | 'lumpSum', label: string) => (
    <TextField
      label={label}
      value={shown(name)}
      onChange={(event) => setTyped({ field: name, text: event.target.value })}
      error={typed.field === name ? error : undefined}
      disabled={name === 'perWatt' && !watts}
      helperText={name === 'perWatt' && !watts ? 'Add panels first' : undefined}
      slotProps={{
        htmlInput: { inputMode: 'decimal', maxLength: 12 },
        input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
      }}
    />
  )
  const breakdown = <Breakdown totals={totals} hasSystem={hasSystem} commission={commission} />

  if (!onSave)
    return (
      <ReadWindow costs={costs} onClose={onClose}>
        {costs ? (
          breakdown
        ) : (
          <Breakdown totals={totals} hasSystem={hasSystem} commission={commission} only="commission" />
        )}
      </ReadWindow>
    )

  return (
    <FormDialog
      title={title}
      description={description}
      actions={!phone && <HideCosts costs={costs} />}
      size="sm"
      submitLabel="Save"
      dirty={typed.text !== start.text || (typed.field !== start.field && typed.text !== '')}
      state={state}
      failedMessage="Couldn't save the commission. Check your connection and try again."
      onClose={onClose}
      onSubmit={() => {
        setTried(true)
        if (amountError(typed.text)) return
        void send(async () => {
          await onSave({ perWatt: '', lumpSum: '', [typed.field]: typed.text.trim() })
        })
      }}
    >
      {phone && <HideCosts costs={costs} />}
      {note}
      <FormSection
        title="Your Commission"
        description={hasSystem ? 'Enter either one. The other fills in by itself.' : undefined}
        headingLevel={3}
      >
        <FieldGrid columns={2}>
          {hasSystem && field('perWatt', 'Per Watt')}
          {field('lumpSum', 'Lump Sum')}
        </FieldGrid>
      </FormSection>
      {costs && (
        <FormSection title="Price Breakdown" description={sizeText(totals.kw, hasSystem)} headingLevel={3}>
          {breakdown}
        </FormSection>
      )}
    </FormDialog>
  )
}

const sizeText = (kw: number, hasSystem: boolean) =>
  hasSystem
    ? kw
      ? `System Size: ${formatNumber(Math.round(kw * 100) / 100)} kW`
      : 'Add panels to see the price per watt (PPW).'
    : undefined

/** There, the switch has no room beside the title, so it goes under it. */
const usePhone = () => useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))

/** A switch, so it says whether costs are hidden now. */
function HideCosts({ costs }: Pick<CommissionDialogProps, 'costs'>) {
  if (!costs) return null
  return (
    // As tall as the close button, to line up with it.
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0, height: size.menuIcon }}>
      <FormControlLabel
        label="Hide Costs"
        labelPlacement="start"
        sx={{ m: 0, gap: 0.5, '& .MuiFormControlLabel-label': textStyle.label }}
        control={
          <Switch
            size="small"
            color="secondary"
            checked={!costs.shown}
            onChange={(_, hide) => costs.onShow(!hide)}
          />
        }
      />
      <InfoTip label="About Hide Costs">
        Hides every cost on the proposal and in Your Build. The Price Breakdown in here always shows.
      </InfoTip>
    </Box>
  )
}

interface Line {
  label: string
  info?: string
  /** What the line does to the ones above it. */
  sign?: '+' | '='
  amount: number
  /** The two results stand out, the last one most. */
  result?: 'base' | 'system'
  /** A PPW is a price per watt, so it has no amount beside it. */
  ppw?: boolean
}

/**
 * How the price comes about, to read from the top down: the costs make the base price, and the
 * commission on top of it the system's. What goes in is in dollars and, for a system with panels, per watt;
 * the two PPWs are per watt only.
 */
function Breakdown({
  totals: { baseCost, extraCost, kw },
  hasSystem,
  commission,
  only,
}: Pick<CommissionDialogProps, 'totals' | 'hasSystem'> & { commission: number; only?: 'commission' }) {
  const watts = kw * 1000
  const cost = baseCost + extraCost
  const added: Line = {
    label: 'Commission',
    info: 'Added on top of the cost. The commission you actually earn depends on the plan type chosen.',
    sign: only ? undefined : '+',
    amount: commission,
  }
  const lines: Line[] = only
    ? [added]
    : [
        {
          label: 'Base Cost',
          info: hasSystem
            ? 'Panels, inverter, battery, adders, main service and extended warranties.'
            : 'Battery, adders, main service and extended warranties.',
          amount: baseCost,
        },
        {
          label: 'Extra Cost',
          info: 'Fees set by the office, such as permit and design fees.',
          sign: '+',
          amount: extraCost,
        },
        {
          label: hasSystem ? 'Base PPW' : 'Total Cost',
          info: hasSystem
            ? 'Price per watt before commission: Base Cost plus Extra Cost, divided by the watts in the system.'
            : 'Base Cost plus Extra Cost, before commission.',
          sign: '=',
          amount: cost,
          result: 'base',
          ppw: hasSystem,
        },
        added,
        {
          label: hasSystem ? 'System PPW' : 'Total With Commission',
          info: hasSystem
            ? 'Price per watt with commission: Base PPW plus your commission per watt.'
            : 'Total Cost plus your commission.',
          sign: '=',
          amount: cost + commission,
          result: 'system',
          ppw: hasSystem,
        },
      ]
  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: `${radius.control}px`, overflow: 'hidden' }}>
      <Table
        size="small"
        aria-label="Price Breakdown"
        sx={{
          '& th, & td': { px: { xs: 1, sm: 1.5 }, py: 1.25 },
          '& thead th': { whiteSpace: 'nowrap' },
          '& tbody tr:last-child > *': { borderBottom: 0 },
          '& tbody th': { ...textStyle.small, color: 'text.primary' },
          '& .base > *': { bgcolor: 'st.toolStrip', fontWeight: 'fontWeightBold' },
          '& .system > *': {
            bgcolor: 'st.accentBg',
            color: 'st.accent',
            ...textStyle.itemTitle,
          },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell>Description</TableCell>
            <TableCell align="right">Amount</TableCell>
            {hasSystem && <TableCell align="right">Per Watt</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {lines.map(({ label, info, sign, amount, result, ppw }) => (
            <TableRow key={label} className={result}>
              <TableCell component="th" scope="row" colSpan={ppw ? 2 : undefined}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {!only && (
                    <Box
                      component="span"
                      aria-hidden
                      sx={{ width: (theme) => theme.spacing(2), flexShrink: 0, color: 'text.secondary' }}
                    >
                      {sign}
                    </Box>
                  )}
                  {label}
                  {info && <InfoTip label={`About ${label}`}>{info}</InfoTip>}
                </Box>
              </TableCell>
              {!ppw && <TableCell align="right">{formatCurrency(amount)}</TableCell>}
              {hasSystem && (
                <TableCell align="right">{watts ? formatCurrency(amount / watts) : '--'}</TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  )
}

/** The same window once a plan is accepted: nothing to fill in. */
function ReadWindow({
  costs,
  onClose,
  children,
}: Pick<CommissionDialogProps, 'costs' | 'onClose'> & { children: ReactNode }) {
  const titleId = useId()
  const phone = usePhone()
  return (
    <Dialog open onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="sm">
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, px: { xs: 2, sm: 2.5 }, py: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id={titleId} variant="h1" component="h2">
            {title}
          </Typography>
          <Typography color="textSecondary">{description}</Typography>
        </Box>
        {!phone && <HideCosts costs={costs} />}
        <IconButton aria-label="Close" onClick={onClose} edge="end">
          <CloseIcon />
        </IconButton>
      </Box>
      <DialogContent sx={{ px: { xs: 2, sm: 2.5 }, pt: 0 }}>
        {phone && <HideCosts costs={costs} />}
        {children}
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onClose}>
          Done
        </Button>
      </DialogActions>
    </Dialog>
  )
}
