import CheckCircle from '@mui/icons-material/CheckCircle'
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import Typography from '@mui/material/Typography'
import { useId, useRef, useState } from 'react'
import type { Acknowledgement, AcknowledgementId, AccountFile, ProposalPlan } from '../../api/types'
import { formatDate } from '../../lib/format'
import { acknowledgementGroups, acknowledgementIds } from './acknowledgements'

export interface OrderAcknowledgementProps {
  plan: ProposalPlan | undefined
  saved: Acknowledgement
  /** The order's files, to say whether a utility bill is one of them. */
  files: readonly AccountFile[]
  /** The order is with the office, so this can only be read. */
  locked: boolean
  /** Saves each check as it's made. Fails if it couldn't. Left out when locked. */
  onSave?: (checked: AcknowledgementId[]) => Promise<unknown>
  /** Left out where nothing can be added. */
  onUploadBill?: () => void
}

/** What the dealer checks off to show they know what approval takes. None of it has to be done yet. */
export function OrderAcknowledgement({
  plan,
  saved,
  files,
  locked,
  onSave,
  onUploadBill,
}: OrderAcknowledgementProps) {
  const id = useId()
  const [checked, setChecked] = useState(saved.checked)
  const known = useRef(saved.checked)
  const queue = useRef(Promise.resolve())
  const latest = useRef(0)
  const all = acknowledgementIds(plan)
  const bills = files.filter((f) => f.type === 'Utility')

  /** One at a time and in order, so quick checks can't overwrite each other. */
  function toggle(statement: AcknowledgementId, on: boolean) {
    const next = all.filter((s) => (s === statement ? on : checked.includes(s)))
    const turn = ++latest.current
    setChecked(next)
    queue.current = queue.current.then(async () => {
      try {
        await onSave?.(next)
        known.current = next
      } catch {
        // The page says it failed. The boxes go back to what is saved.
      }
      if (turn === latest.current) setChecked(known.current)
    })
  }

  return (
    <>
      {acknowledgementGroups(plan).map((group) => (
        <Box key={group.title} sx={{ display: 'grid', gap: 0.5 }}>
          <Typography variant="h3">{group.title}</Typography>
          {group.statements.map(({ id: statement, text, points }) => (
            <Box key={statement}>
              {locked ? (
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {checked.includes(statement) ? (
                    <CheckCircle titleAccess="Checked" color="secondary" fontSize="small" />
                  ) : (
                    <RadioButtonUnchecked titleAccess="Not checked" color="disabled" fontSize="small" />
                  )}
                  <span>{text}</span>
                </Box>
              ) : (
                <FormControlLabel
                  label={text}
                  sx={{ alignItems: 'flex-start', mr: 0 }}
                  control={
                    <Checkbox
                      color="secondary"
                      size="small"
                      checked={checked.includes(statement)}
                      onChange={(event) => toggle(statement, event.target.checked)}
                      slotProps={{
                        input: { 'aria-describedby': points && `${id}-${statement}` },
                      }}
                      // In line with the first line of the text.
                      sx={{ mt: -0.75 }}
                    />
                  }
                />
              )}
              {points && (
                <Box component="ul" id={`${id}-${statement}`} sx={{ m: 0, pl: 6 }}>
                  {points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </Box>
              )}
              {statement === 'utilityBill' && (
                <Box sx={{ pl: 4, pt: 0.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2" color="textSecondary" sx={{ overflowWrap: 'anywhere' }}>
                    {bills.length
                      ? `On this order: ${bills.map((f) => f.name).join(', ')}`
                      : 'No utility bill on this order yet.'}
                  </Typography>
                  {!locked && !bills.length && onUploadBill && (
                    <Button size="small" variant="outlined" onClick={onUploadBill}>
                      Add Utility Bill
                    </Button>
                  )}
                </Box>
              )}
            </Box>
          ))}
        </Box>
      ))}
      {saved.by && saved.on && (
        <Typography variant="body2" color="textSecondary">
          Acknowledged by {saved.by}, {formatDate(saved.on)}
        </Typography>
      )}
    </>
  )
}
