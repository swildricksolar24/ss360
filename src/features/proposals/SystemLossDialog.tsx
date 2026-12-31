import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { SystemLosses } from '../../api/types'
import { FieldGrid, FormDialog, FormSection, TextField, useFormSending } from '../../components/form'
import { changedLosses, formatLoss, lossCategories, readLosses, typedLosses } from './systemLoss'

export interface SystemLossDialogProps {
  /** e.g. "Array 1". */
  array: string
  /** Left out for the standard ones. */
  losses?: SystemLosses
  /** Says that saving clears the plans. */
  clearsPlans?: boolean
  /** Undefined for the standard ones. The window stays open with an error if this fails. */
  onSave: (losses: SystemLosses | undefined) => unknown
  onClose: () => void
}

/** What an array loses to dirt, shade, wiring and so on. More loss means less production. */
export function SystemLossDialog({ array, losses, clearsPlans, onSave, onClose }: SystemLossDialogProps) {
  const [start] = useState(() => typedLosses(losses))
  const [typed, setTyped] = useState(start)
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()
  const read = readLosses(typed)

  return (
    <FormDialog
      title="Calculate System Loss"
      description={array}
      size="sm"
      submitLabel="Save"
      dirty={JSON.stringify(typed) !== JSON.stringify(start)}
      state={state}
      failedMessage="Couldn't save the system loss. Check your connection and try again."
      onClose={onClose}
      onSubmit={() => {
        setTried(true)
        if (!read.wrong.length)
          void send(async () => {
            await onSave(changedLosses(read.losses))
          })
      }}
    >
      {clearsPlans && (
        <Alert severity="info">
          A change here clears the current plans, because their figures no longer match. Generate them again
          after.
        </Alert>
      )}
      <FormSection
        title="Losses"
        headingLevel={3}
        description="Change these to change how much of its production this array loses."
      >
        <FieldGrid columns={2}>
          {lossCategories.map(({ id, label }) => (
            <TextField
              key={id}
              label={`${label} (%)`}
              value={typed[id]}
              onChange={(event) => setTyped({ ...typed, [id]: event.target.value })}
              error={tried && read.wrong.includes(id) ? 'Enter 0 to 100' : undefined}
              slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 6 } }}
            />
          ))}
        </FieldGrid>
        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
          <Typography variant="h3" component="p" sx={{ flex: 1 }} aria-live="polite">
            Estimated System Losses: {read.wrong.length ? '--' : formatLoss(read.losses)}
          </Typography>
          <Button size="small" variant="outlined" onClick={() => setTyped(typedLosses())}>
            Reset to Standard
          </Button>
        </Box>
      </FormSection>
    </FormDialog>
  )
}
