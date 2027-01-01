import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { NewOrderFix, Order, OrderReview } from '../../api/types'
import { StatusChip } from '../../components/data'
import { FormDialog, TextField, useFormSending } from '../../components/form'
import { allReasons, canSendBack, fixGroups, openFixes, suggestedFixes } from './fixReasons'

/** The live portal's limit for the checklist's notes. */
const maxNote = 300

export interface SendBackDialogProps {
  order: Pick<Order, 'proposalNumber' | 'name' | 'orderStatus' | 'fixes'>
  /** The checklist as it is now. Its "No" answers start checked. */
  review: OrderReview
  financed: boolean
  /** The window stays open with an error if this fails. */
  onSend: (fixes: NewOrderFix[]) => Promise<unknown>
  onClose: () => void
}

/** What is picked to start with, and each one's note: what the dealer still has, then what the checklist found. */
function startingNotes({
  order,
  review,
  financed,
}: Pick<SendBackDialogProps, 'order' | 'review' | 'financed'>) {
  const asked = order.orderStatus === 'Attention Required' ? order.fixes : openFixes(order.fixes)
  return Object.fromEntries(
    [...suggestedFixes(review, financed), ...asked].map(({ reason, note }) => [reason, note]),
  )
}

/** Sends an order back to the dealer: check the usual reasons, and each becomes a to-do on their side. */
export function SendBackDialog({ order, review, financed, onSend, onClose }: SendBackDialogProps) {
  const [started] = useState(() => startingNotes({ order, review, financed }))
  /** The note of each reason that is checked. */
  const [notes, setNotes] = useState<Record<string, string>>(started)
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()
  const found = new Set(suggestedFixes(review, financed).map((f) => f.reason))
  const fixes = allReasons.flatMap(({ id }): NewOrderFix[] =>
    id in notes ? [{ reason: id, note: notes[id].trim() }] : [],
  )

  const check = (id: string, checked: boolean) =>
    setNotes(({ [id]: note, ...others }) =>
      checked ? { ...others, [id]: note ?? started[id] ?? '' } : others,
    )

  async function submit() {
    setTried(true)
    if (!canSendBack(fixes)) return
    if (await send(async () => void (await onSend(fixes)))) onClose()
  }

  return (
    <FormDialog
      title="Send Back to Dealer"
      description={`Order ${order.proposalNumber}, ${order.name}`}
      size="md"
      submitLabel={fixes.length > 1 ? `Send Back ${fixes.length} Items` : 'Send Back'}
      onSubmit={() => void submit()}
      onClose={onClose}
      dirty={JSON.stringify(notes) !== JSON.stringify(started)}
      state={state}
      failedMessage="Couldn't send the order back. Check your connection and try again."
    >
      <Typography>Check what needs fixing. The dealer gets each one as a to-do.</Typography>
      {tried && !fixes.length && <Alert severity="error">Check at least one thing to fix.</Alert>}
      <Box
        sx={{
          display: 'grid',
          alignItems: 'start',
          columnGap: 3,
          rowGap: 1.5,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
        }}
      >
        {fixGroups(financed).map(({ title, reasons }) => (
          <Box
            key={title}
            component="fieldset"
            sx={{ display: 'grid', gap: 0.5, minWidth: 0, m: 0, p: 0, border: 0 }}
          >
            <Typography component="legend" variant="h3" sx={{ p: 0, mb: 0.5 }}>
              {title}
            </Typography>
            {reasons.map(({ id, label, needsNote = false }) => {
              const checked = id in notes
              return (
                <Box key={id} sx={{ display: 'grid', gap: 0.5 }}>
                  <Box
                    sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
                  >
                    <FormControlLabel
                      label={label}
                      control={
                        <Checkbox
                          color="secondary"
                          size="small"
                          checked={checked}
                          onChange={(event) => check(id, event.target.checked)}
                        />
                      }
                      sx={{ mr: 0 }}
                    />
                    {found.has(id) && <StatusChip label="From Checklist" />}
                  </Box>
                  {checked && (
                    <Box sx={{ pl: 3.5, pb: 1 }}>
                      <TextField
                        label={needsNote ? 'What needs fixing' : 'Note'}
                        required={needsNote}
                        multiline
                        value={notes[id]}
                        onChange={(event) => setNotes({ ...notes, [id]: event.target.value })}
                        error={tried && needsNote && !notes[id].trim() ? 'Say what needs fixing' : undefined}
                        slotProps={{ htmlInput: { maxLength: maxNote } }}
                      />
                    </Box>
                  )}
                </Box>
              )
            })}
          </Box>
        ))}
      </Box>
    </FormDialog>
  )
}
