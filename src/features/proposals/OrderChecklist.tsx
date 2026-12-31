import Box from '@mui/material/Box'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormLabel from '@mui/material/FormLabel'
import Alert from '@mui/material/Alert'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Checklist, ProposalPlan } from '../../api/types'
import {
  FormActions,
  TextField,
  useActionBarSlot,
  useFormSending,
  useUnsavedChanges,
} from '../../components/form'
import { checklistGroups } from './checklistQuestions'
import { ProposalSection } from './ProposalSection'

/** The live portal's limit. */
const maxNotes = 250

export interface OrderChecklistProps {
  plan: ProposalPlan | undefined
  saved: Checklist
  /** The order is with the office, so the answers can only be read. */
  locked: boolean
  onSave: (checklist: Checklist) => Promise<unknown>
  /** The form's id, for the Save Checklist button in an order's footer. */
  id: string
  /** Shows the account page's green Save bar while there are changes, for a page without a footer. */
  ownBar?: boolean
  /** Tells the footer whether there is something to save, and when it's being saved. */
  onState: (state: ChecklistState) => void
}

export interface ChecklistState {
  dirty: boolean
  saving: boolean
}

/** What the dealer confirms before the order goes in. Can be saved half done; leaving with edits asks first. */
export function OrderChecklist({
  plan,
  saved,
  locked,
  onSave,
  id,
  ownBar = false,
  onState,
}: OrderChecklistProps) {
  const [answers, setAnswers] = useState(saved.answers)
  const [notes, setNotes] = useState(saved.notes)
  const { state, send, reset } = useFormSending()
  const root = useRef<HTMLFormElement>(null)
  const groups = checklistGroups(plan)
  const questions = groups.flatMap((g) => g.questions)
  const answered = questions.filter((q) => answers[q.id]).length
  const dirty = notes !== saved.notes || questions.some((q) => answers[q.id] !== saved.answers[q.id])

  const saving = state === 'sending'
  useEffect(() => onState({ dirty, saving }), [onState, dirty, saving])

  const save = async () => {
    const done = await send(async () => {
      await onSave({ answers, notes })
    })
    if (done) reset()
    return done
  }
  const unsaved = useUnsavedChanges({ dirty, saving, save, form: root })

  const slot = useActionBarSlot()
  const bar = ownBar && (dirty || state !== 'ready') && (
    <FormActions
      tone="changes"
      formId={id}
      primaryLabel={state === 'failed' ? 'Try Again' : 'Save Checklist'}
      busy={saving}
      error={
        state === 'failed' ? "Couldn't save the checklist. Check your connection and try again." : undefined
      }
      cancelLabel="Cancel"
      onCancel={() => {
        setAnswers(saved.answers)
        setNotes(saved.notes)
        reset()
      }}
    />
  )

  return (
    <>
      <Box
        component="form"
        id={id}
        ref={root}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <ProposalSection
          title="Order Checklist"
          description={`${answered} of ${questions.length} answered. Every question needs an answer before the order can be submitted.`}
        >
          {groups.map((group) => (
            <Box key={group.title} sx={{ display: 'grid', gap: 1.5 }}>
              <Typography variant="h3">{group.title}</Typography>
              {group.questions.map((q) => (
                <FormControl key={q.id} component="fieldset" disabled={locked} sx={{ minWidth: 0 }}>
                  <FormLabel
                    component="legend"
                    sx={{
                      typography: 'body1',
                      color: 'text.primary',
                      '&.Mui-focused': { color: 'text.primary' },
                    }}
                  >
                    {q.text}
                  </FormLabel>
                  <RadioGroup
                    row
                    name={q.id}
                    value={answers[q.id] ?? ''}
                    onChange={(event) => setAnswers({ ...answers, [q.id]: event.target.value })}
                    sx={{ columnGap: 2 }}
                  >
                    {q.options.map((option) => (
                      <FormControlLabel
                        key={option}
                        value={option}
                        label={option}
                        control={<Radio color="secondary" />}
                      />
                    ))}
                  </RadioGroup>
                </FormControl>
              ))}
            </Box>
          ))}
          <TextField
            label="Notes"
            required={false}
            multiline
            minRows={3}
            disabled={locked}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            helperText={`${notes.length} of ${maxNotes} characters`}
            slotProps={{ htmlInput: { maxLength: maxNotes } }}
          />
          {state === 'failed' && !ownBar && (
            <Alert severity="error">Couldn't save the checklist. Check your connection and try again.</Alert>
          )}
        </ProposalSection>
      </Box>
      {bar && (slot ? createPortal(bar, slot) : bar)}
      {unsaved.dialog}
    </>
  )
}
