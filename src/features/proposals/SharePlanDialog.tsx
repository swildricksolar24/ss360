import LinkOutlined from '@mui/icons-material/LinkOutlined'
import MailOutlined from '@mui/icons-material/MailOutlined'
import SmsOutlined from '@mui/icons-material/SmsOutlined'
import type { SvgIconComponent } from '@mui/icons-material'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'
import { useId, useState, type ReactNode } from 'react'
import type { Account, PlanShare, ProposalPlan } from '../../api/types'
import { FieldError, FormDialog, TextField, useFormSending } from '../../components/form'
import { radius, size } from '../../theme'
import { EmailsField, emailsProblem } from './EmailsField'
import { customerLink, planTitle } from './savedProposal'

export interface SharePlanDialogProps {
  plan: ProposalPlan
  proposalNumber: string
  account: Account
  /** Whose proposal it is, for the messages. */
  consultant: string
  /** The company's name on its proposals. */
  company: string
  /** The account's other people, to pick from. */
  contactEmails: string[]
  onShare: (share: PlanShare) => Promise<unknown>
  onClose: () => void
}

const phonesOf = (account: Account) =>
  account.phones?.length
    ? account.phones
    : account.phone
      ? [{ type: 'Cell' as const, number: account.phone, smsOptIn: true, primary: true }]
      : []

/** Sends a plan to the customer. Email and text each have a card with its own switch, so it's plain what goes out. */
export function SharePlanDialog({
  plan,
  proposalNumber,
  account,
  consultant,
  company,
  contactEmails,
  onShare,
  onClose,
}: SharePlanDialogProps) {
  const phones = phonesOf(account)
  // Only those who said yes to texts can get one.
  const canText = phones.filter((p) => p.smsOptIn)
  const first = account.name.split(' ')[0]
  const [start] = useState(() => ({
    emailOn: Boolean(account.email),
    textOn: canText.length > 0,
    email: {
      to: account.email ? [account.email] : [],
      cc: account.cc ?? [],
      bcc: account.bcc ?? [],
      subject: `Your proposal from ${company}`,
      message: `Hi ${first},\n\nYour proposal is ready. Take a look, and let me know if you have any questions.\n\n${consultant}\n${company}`,
    },
    text: {
      to: canText
        .filter((p, i) => p.primary || (i === 0 && !canText.some((q) => q.primary)))
        .map((p) => p.number),
      message: `Hi ${first}, this is ${consultant} with ${company.replace(/\.$/, '')}. Your proposal is ready:`,
    },
  }))
  const [form, setForm] = useState(start)
  const [copies, setCopies] = useState(start.email.cc.length + start.email.bcc.length > 0)
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()
  const { emailOn, textOn, email, text } = form
  const setEmail = (change: Partial<typeof email>) =>
    setForm((f) => ({ ...f, email: { ...f.email, ...change } }))
  const setText = (change: Partial<typeof text>) => setForm((f) => ({ ...f, text: { ...f.text, ...change } }))

  const errors = {
    to: email.to.length ? emailsProblem(email.to) : 'Add at least one email',
    cc: emailsProblem(email.cc),
    bcc: emailsProblem(email.bcc),
    subject: email.subject.trim() ? undefined : 'Enter a subject',
    phones: text.to.length ? undefined : 'Pick at least one number',
    message: text.message.trim() ? undefined : 'Enter a message',
  }
  const { phones: noPhone, message: noMessage, ...emailErrors } = errors
  const ok =
    (emailOn || textOn) &&
    (!emailOn || !Object.values(emailErrors).some(Boolean)) &&
    (!textOn || !(noPhone || noMessage))
  const shown = (key: keyof typeof errors) => (tried ? errors[key] : undefined)

  async function submit() {
    setTried(true)
    if (!ok) return
    if (
      await send(
        async () => void (await onShare({ email: emailOn ? email : null, text: textOn ? text : null })),
      )
    )
      onClose()
  }

  const linkNote = (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 1.5,
        py: 1,
        bgcolor: 'st.selected',
        borderRadius: `${radius.control}px`,
        typography: 'body2',
        color: 'text.secondary',
      }}
    >
      <LinkOutlined fontSize="small" />
      The link to the proposal goes at the end.
    </Box>
  )
  const length = text.message.trim().length + 1 + customerLink(proposalNumber, plan.letter).length

  return (
    <FormDialog
      title={`Share Plan ${plan.letter}`}
      description={`${planTitle(plan)} · ${account.name}`}
      submitLabel={emailOn && textOn ? 'Send Email and Text' : textOn ? 'Send Text' : 'Send Email'}
      failedMessage="Couldn't share the plan. Check your connection and try again."
      dirty={form !== start}
      state={state}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      {tried && !emailOn && !textOn && (
        <Alert severity="error">Turn on Email or Text to share the plan.</Alert>
      )}
      <Box
        sx={{
          display: 'grid',
          alignItems: 'start',
          gap: 1.5,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
        }}
      >
        <Channel
          icon={MailOutlined}
          title="Email"
          offNote="No email will be sent."
          on={emailOn}
          onSwitch={(on) => setForm({ ...form, emailOn: on })}
        >
          <EmailsField
            label="To"
            required
            known={contactEmails}
            value={email.to}
            onChange={(to) => setEmail({ to })}
            error={shown('to')}
            labelAction={
              !copies && (
                <Button
                  size="small"
                  color="secondary"
                  onClick={() => setCopies(true)}
                  sx={{ minHeight: 0, py: 0, my: -0.5 }}
                >
                  Add Cc / Bcc
                </Button>
              )
            }
          />
          {copies && (
            <>
              <EmailsField
                label="Cc"
                known={contactEmails}
                value={email.cc}
                onChange={(cc) => setEmail({ cc })}
                error={shown('cc')}
              />
              <EmailsField
                label="Bcc"
                known={contactEmails}
                value={email.bcc}
                onChange={(bcc) => setEmail({ bcc })}
                error={shown('bcc')}
              />
            </>
          )}
          <TextField
            label="Subject"
            required
            value={email.subject}
            onChange={(e) => setEmail({ subject: e.target.value })}
            error={shown('subject')}
          />
          <TextField
            label="Message"
            multiline
            minRows={6}
            value={email.message}
            onChange={(e) => setEmail({ message: e.target.value })}
          />
          {linkNote}
        </Channel>
        <Channel
          icon={SmsOutlined}
          title="Text"
          offNote={
            canText.length
              ? 'No text will be sent.'
              : phones.length
                ? 'None of their numbers has SMS Opt-In.'
                : 'They have no phone number.'
          }
          disabled={!canText.length}
          on={textOn}
          onSwitch={(on) => setForm({ ...form, textOn: on })}
        >
          <Phones
            phones={phones}
            value={text.to}
            onChange={(to) => setText({ to })}
            error={shown('phones')}
          />
          <TextField
            label="Message"
            required
            multiline
            minRows={4}
            value={text.message}
            onChange={(e) => setText({ message: e.target.value })}
            error={shown('message')}
            helperText={`${length} characters with the link`}
          />
          {linkNote}
        </Channel>
      </Box>
    </FormDialog>
  )
}

interface ChannelProps {
  icon: SvgIconComponent
  title: string
  /** Shows in place of the fields while it's off. */
  offNote: string
  on: boolean
  disabled?: boolean
  onSwitch: (on: boolean) => void
  children: ReactNode
}

function Channel({ icon: Icon, title, offNote, on, disabled, onSwitch, children }: ChannelProps) {
  const id = useId()
  return (
    <Box
      component="section"
      aria-labelledby={id}
      sx={{
        minWidth: 0,
        bgcolor: 'background.paper',
        border: 1,
        borderColor: on ? 'st.cardOutline' : 'divider',
        borderRadius: `${radius.card}px`,
      }}
    >
      <Box
        component="label"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          p: 1.5,
          cursor: disabled ? 'default' : 'pointer',
        }}
      >
        <Box
          sx={{
            width: size.menuIcon,
            height: size.menuIcon,
            flex: 'none',
            display: 'grid',
            placeItems: 'center',
            borderRadius: `${radius.control}px`,
            bgcolor: on ? 'primary.main' : 'st.pill',
            color: on ? 'primary.contrastText' : 'text.secondary',
          }}
        >
          <Icon />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id={id} variant="h2" component="h3">
            {title}
          </Typography>
          {!on && (
            <Typography variant="body2" color="textSecondary">
              {offNote}
            </Typography>
          )}
        </Box>
        <Switch
          checked={on}
          disabled={disabled}
          onChange={(_, next) => onSwitch(next)}
          slotProps={{ input: { 'aria-label': `Send ${title}` } }}
        />
      </Box>
      {on && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5, px: 2, pb: 2 }}>
          {children}
        </Box>
      )}
    </Box>
  )
}

interface PhonesProps {
  phones: ReturnType<typeof phonesOf>
  value: string[]
  onChange: (numbers: string[]) => void
  error?: string
}

function Phones({ phones, value, onChange, error }: PhonesProps) {
  const id = useId()
  return (
    <Box role="group" aria-labelledby={id} aria-describedby={error && `${id}-error`}>
      <Typography id={id} variant="subtitle2" component="p">
        To
      </Typography>
      {phones.map(({ type, number, smsOptIn }) => (
        <FormControlLabel
          key={`${type}-${number}`}
          disabled={!smsOptIn}
          control={
            <Checkbox
              size="small"
              checked={value.includes(number)}
              onChange={(_, on) => onChange(on ? [...value, number] : value.filter((n) => n !== number))}
            />
          }
          label={`${type} ${number}${smsOptIn ? '' : ' (no SMS Opt-In)'}`}
          sx={{ display: 'flex', '& .MuiFormControlLabel-label': { typography: 'body2' } }}
        />
      ))}
      {error && (
        <Typography id={`${id}-error`} component="div" variant="body2" color="error">
          <FieldError>{error}</FieldError>
        </Typography>
      )}
    </Box>
  )
}
