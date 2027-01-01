import CheckCircle from '@mui/icons-material/CheckCircleOutlined'
import Cancel from '@mui/icons-material/CancelOutlined'
import ErrorOutline from '@mui/icons-material/ErrorOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormLabel from '@mui/material/FormLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Typography from '@mui/material/Typography'
import { Fragment, useEffect, useRef, useState } from 'react'
import type { NewOrderFix, Order, OrderReview } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import {
  goToFirstError,
  SelectField,
  TextField,
  useFormSending,
  useUnsavedChanges,
} from '../../components/form'
import { layout, textStyle } from '../../theme'
import { AccountSection } from '../accounts/AccountSection'
import { reasonFor, sentBack } from './fixReasons'
import {
  answeredIn,
  approvalWarning,
  asked,
  decision,
  missingNotes,
  openFollowUps,
  picked,
  reviewParts,
  sameReview,
  withAnswer,
  type ReviewGroup,
  type ReviewPart,
  type ReviewQuestion,
  type ReviewResult,
} from './orderReview'
import { SendBackDialog } from './SendBackDialog'

/** The live portal's limit. */
const maxNotes = 300

export interface ReviewFormState {
  dirty: boolean
  saving: boolean
}

/** A submit button with this value, e.g. in the page's footer, sends the order back to the dealer. */
export const sendBackValue = 'sendBack'

export interface OrderChecklistFormProps {
  order: Order
  /** The form's id, for the Save button in the page's footer. */
  id: string
  saved: OrderReview
  financed: boolean
  /** The order is approved, canceled or on hold, so the answers can only be read. */
  locked: boolean
  onSave: (review: OrderReview) => Promise<unknown>
  /** Saves it too, and gives the dealer what to fix. */
  onSendBack: (review: OrderReview, fixes: NewOrderFix[]) => Promise<unknown>
  /** Tells the footer whether there is something to save, and when it's being saved. */
  onState: (state: ReviewFormState) => void
}

/**
 * What the office checks on a submitted order. Answers can lead to more questions, and some need a note.
 * The last part decides where the order goes. Sending it back to the dealer asks what they have to fix first.
 * Can be saved half done; leaving with edits asks first.
 */
export function OrderChecklistForm({
  order,
  id,
  saved,
  financed,
  locked,
  onSave,
  onSendBack,
  onState,
}: OrderChecklistFormProps) {
  const [review, setReview] = useState(saved)
  const [tried, setTried] = useState(false)
  const [warning, setWarning] = useState<string>()
  /** The review to send back, while asking what the dealer has to fix. */
  const [sending, setSending] = useState<OrderReview>()
  const { state, send, reset } = useFormSending()
  const root = useRef<HTMLFormElement>(null)
  const dirty = !sameReview(review, saved)
  const saving = state === 'sending'
  useEffect(() => onState({ dirty, saving }), [onState, dirty, saving])

  const unfinishedIn = (checked: OrderReview) =>
    new Set([...missingNotes(checked, financed), ...openFollowUps(checked, financed)])
  const unfinished = unfinishedIn(review)

  /** Not saved yet: that happens once what to fix is picked. */
  function askWhatToFix() {
    const next = sentBack(review)
    if (unfinishedIn(next).size) setTried(true)
    else setSending(next)
    return false
  }

  const save = async () => {
    if (decision(review) === 'Attention Required' && order.orderStatus !== 'Attention Required')
      return askWhatToFix()
    if (unfinished.size) {
      setTried(true)
      return false
    }
    const done = await send(async () => {
      await onSave(review)
    })
    if (done) {
      setTried(false)
      reset()
    }
    return done
  }
  const unsaved = useUnsavedChanges({ dirty, saving, save, form: root })

  function answer(question: string, value: string | undefined) {
    if (question === 'orderApproved' && value === 'Yes') {
      const problem = approvalWarning(review, financed)
      if (problem) return setWarning(problem)
    }
    setReview(withAnswer(review, question, value))
  }

  const [validation, documents, engineering, approval] = reviewParts(financed).map((part) => (
    <Part
      key={part.title}
      part={part}
      review={review}
      locked={locked || saving}
      errors={tried ? unfinished : undefined}
      onAnswer={answer}
      onNote={(note, text) => setReview({ ...review, notes: { ...review.notes, [note]: text } })}
    />
  ))

  return (
    <>
      <Box
        component="form"
        id={id}
        ref={root}
        noValidate
        aria-label="Processing Checklist"
        onSubmit={(event) => {
          event.preventDefault()
          const { submitter } = event.nativeEvent as SubmitEvent
          if ((submitter as HTMLButtonElement | null)?.value === sendBackValue) {
            askWhatToFix()
            goToFirstError(root.current)
          } else if (dirty) void save().then((done) => !done && goToFirstError(root.current))
        }}
        sx={{ containerType: 'inline-size' }}
      >
        <Box
          sx={{
            display: 'grid',
            alignItems: 'start',
            gap: 1.5,
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              [`@${layout.reviewColumns}`]: 'repeat(3, minmax(0, 1fr))',
            },
          }}
        >
          {validation}
          {documents}
          <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
            {engineering}
            {approval}
          </Box>
        </Box>
        {tried && unfinished.size > 0 && (
          <Alert severity="error" sx={{ mt: 2 }}>
            Some answers need more before the checklist can be saved.
          </Alert>
        )}
        {state === 'failed' && (
          <Alert severity="error" sx={{ mt: 2 }}>
            Couldn't save the checklist. Check your connection and try again.
          </Alert>
        )}
      </Box>
      {warning && (
        <ConfirmDialog
          title="Confirm Order Approval"
          confirmLabel="Yes, Approve"
          closeLabel="No"
          failedMessage="Couldn't approve the order."
          onConfirm={async () => setReview(withAnswer(review, 'orderApproved', 'Yes'))}
          onClose={() => setWarning(undefined)}
        >
          <Typography>{warning}</Typography>
        </ConfirmDialog>
      )}
      {sending && (
        <SendBackDialog
          order={order}
          review={sending}
          financed={financed}
          onSend={async (fixes) => {
            await onSendBack(sending, fixes)
            setReview(sending)
            setTried(false)
          }}
          onClose={() => setSending(undefined)}
        />
      )}
      {unsaved.dialog}
    </>
  )
}

interface PartProps {
  part: ReviewPart
  review: OrderReview
  locked: boolean
  /** Questions and notes that still need something, once saving was tried. */
  errors?: ReadonlySet<string>
  onAnswer: (question: string, value: string | undefined) => void
  onNote: (id: string, text: string) => void
}

function Part({ part, ...rest }: PartProps) {
  const { answered, all } = answeredIn(part, rest.review)
  return (
    <AccountSection title={part.title} aside={`${answered} of ${all} questions are answered`}>
      <Box sx={{ display: 'grid', gap: 3 }}>
        {part.groups.map((group) => (
          <Group key={group.id} group={group} {...rest} />
        ))}
      </Box>
    </AccountSection>
  )
}

function Group({
  group,
  review,
  locked,
  errors,
  onAnswer,
  onNote,
}: Omit<PartProps, 'part'> & { group: ReviewGroup }) {
  const { answers, notes } = review
  const top = new Set(group.questions.map((q) => q.id))
  const all = asked(group.questions, answers)
  const noteField = (id: string, label: string, required: boolean) => (
    <TextField
      label={label}
      required={required}
      multiline
      minRows={2}
      disabled={locked}
      value={notes[id] ?? ''}
      onChange={(e) => onNote(id, e.target.value)}
      helperText={`${(notes[id] ?? '').length} of ${maxNotes} characters`}
      error={errors?.has(id) && required ? 'Please add a note' : undefined}
      slotProps={{ htmlInput: { maxLength: maxNotes } }}
    />
  )
  return (
    <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
      {group.title && <Typography variant="h3">{group.title}</Typography>}
      {all.map((question) => {
        const option = picked(question, answers)
        return (
          <Fragment key={question.id}>
            <Question
              question={question}
              value={answers[question.id]}
              result={option?.result}
              followUp={!top.has(question.id)}
              locked={locked}
              error={errors?.has(question.id) && !answers[question.id]}
              onAnswer={(value) => onAnswer(question.id, value)}
            />
            {option?.noteBox &&
              noteField(option.noteBox.id, option.noteBox.label, option.noteBox.required ?? false)}
          </Fragment>
        )
      })}
      {noteField(
        group.id,
        'Notes',
        all.some((q) => picked(q, answers)?.needsNote),
      )}
    </Box>
  )
}

const results = {
  Proceed: { icon: CheckCircle, color: 'secondary.main' },
  'Attention Required': { icon: ErrorOutline, color: 'error.main' },
  Reject: { icon: Cancel, color: 'error.main' },
} satisfies Record<ReviewResult, unknown>

interface QuestionProps {
  question: ReviewQuestion
  value: string | undefined
  result: ReviewResult | undefined
  followUp: boolean
  locked: boolean
  error?: boolean
  onAnswer: (value: string | undefined) => void
}

function Question({ question, value, result, followUp, locked, error, onAnswer }: QuestionProps) {
  const { id, text, options, asList } = question
  const indent = followUp ? { pl: 2, borderLeft: 2, borderColor: 'st.accentLine' } : {}
  if (asList)
    return (
      <Box sx={indent}>
        <SelectField
          label={text}
          required
          disabled={locked}
          options={options.map((o) => ({ value: o.value, label: o.value }))}
          value={value ?? ''}
          onChange={onAnswer}
          error={error ? 'Please pick a reason' : undefined}
        />
      </Box>
    )
  const Icon = result && results[result].icon
  const toFix = value === 'No' ? reasonFor(id) : undefined
  return (
    <FormControl component="fieldset" disabled={locked} error={error} sx={{ minWidth: 0, ...indent }}>
      <FormLabel
        component="legend"
        sx={{
          typography: 'body1',
          color: 'text.primary',
          '&.Mui-focused, &.Mui-disabled': { color: 'text.primary' },
        }}
      >
        {text}
      </FormLabel>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5 }}>
        <RadioGroup row name={id} value={value ?? ''} onChange={(e) => onAnswer(e.target.value)}>
          {options.map((o) => (
            <FormControlLabel
              key={o.value}
              value={o.value}
              label={o.value}
              control={
                <Radio
                  color="secondary"
                  size="small"
                  slotProps={{ input: { 'aria-invalid': error || undefined } }}
                />
              }
            />
          ))}
        </RadioGroup>
        {result && Icon && (
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              ...textStyle.chip,
              color: results[result].color,
            }}
          >
            <Icon fontSize="small" />
            {result}
          </Box>
        )}
        {value && !followUp && !locked && (
          <Button
            size="small"
            aria-label={`Clear: ${text}`}
            onClick={() => onAnswer(undefined)}
            sx={{ ml: 'auto' }}
          >
            Clear
          </Button>
        )}
      </Box>
      {toFix && (
        <Typography variant="body2" color="textSecondary">
          Dealer to-do: {toFix.label}
        </Typography>
      )}
      {error && (
        <Typography variant="body2" color="error">
          Please answer this too
        </Typography>
      )}
    </FormControl>
  )
}
