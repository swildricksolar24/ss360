import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Switch from '@mui/material/Switch'
import { useId, useState, type ReactNode } from 'react'
import { ListRow, RowList } from '../../components/data'
import { FieldGrid, FormDialog, FormSection, TextField, useFormSending } from '../../components/form'
import { formatCurrency } from '../../lib/format'
import { parseNumber } from '../../lib/parseNumber'
import { amountError, type ProposalForm } from './newProposal'
import type { ProposalTotals } from './proposalTotals'

type Commission = Pick<ProposalForm, 'perWatt' | 'lumpSum'>

export interface CommissionDialogProps {
  /** Only one of the two is kept: the one that was typed. The other is worked out from it. */
  value: Commission
  totals: Pick<ProposalTotals, 'baseCost' | 'extraCost' | 'kw'>
  /** Whether costs show, here, on the page and in Your Build. Left out when the dealer always hides them. */
  costs?: { shown: boolean; onShow: (shown: boolean) => void }
  /** Above the fields, e.g. what a change does to the plans. */
  note?: ReactNode
  /** The window stays open with an error if this fails. Left out when the commission can only be read. */
  onSave?: (commission: Commission) => unknown
  onClose: () => void
}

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
 * The commission and what it's worked out from, off the page so a customer looking on doesn't see it.
 * Opens from the dollar sign at the top of Your Build. As on live, typing the commission per watt works
 * out the lump sum, and the other way around.
 */
export function CommissionDialog({ value, totals, costs, note, onSave, onClose }: CommissionDialogProps) {
  const { baseCost, extraCost } = totals
  const watts = totals.kw * 1000
  const titleId = useId()
  const switchId = useId()
  const [start] = useState(() => startWith(value, watts))
  const [typed, setTyped] = useState(start)
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()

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
      helperText={name === 'perWatt' && !watts ? 'Needs panels' : undefined}
      slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 12 } }}
    />
  )
  const perWatt = (n: number) => (watts ? formatCurrency(n / watts) : '--')
  const cost = baseCost + extraCost

  const figures = (
    <RowList label="Commission and costs">
      {onSave ? null : (
        <ListRow compact detail="Per Watt" end={commission && watts ? perWatt(commission) : '--'} />
      )}
      <ListRow compact detail="Commission" end={<b>{formatCurrency(commission)}</b>} />
      {costs?.shown && (
        <>
          <ListRow compact detail="Base Cost" end={formatCurrency(baseCost)} />
          <ListRow compact detail="Extra Cost (fees)" end={formatCurrency(extraCost)} />
          <ListRow compact detail="Base PPW" end={perWatt(cost)} />
          <ListRow compact detail="System PPW (with commission)" end={perWatt(cost + commission)} />
        </>
      )}
      {costs && (
        <ListRow
          compact
          detail={<label htmlFor={switchId}>Show costs here, on the page and in Your Build</label>}
          end={
            <Switch id={switchId} size="small" checked={costs.shown} onChange={(_, on) => costs.onShow(on)} />
          }
        />
      )}
    </RowList>
  )

  if (!onSave)
    return (
      <Dialog open onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="xs">
        <DialogTitle id={titleId}>Commission</DialogTitle>
        <DialogContent>{figures}</DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={onClose}>
            Done
          </Button>
        </DialogActions>
      </Dialog>
    )

  return (
    <FormDialog
      title="Commission"
      description="Only for you. The customer doesn't see it."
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
      {note}
      <FormSection
        title="Per watt or lump sum"
        description="Type either one. The other is worked out from it."
        headingLevel={3}
      >
        <FieldGrid columns={2}>
          {field('perWatt', 'Per Watt ($)')}
          {field('lumpSum', 'Lump Sum ($)')}
        </FieldGrid>
        {figures}
      </FormSection>
    </FormDialog>
  )
}
