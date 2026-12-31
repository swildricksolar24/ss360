import Add from '@mui/icons-material/Add'
import CloseIcon from '@mui/icons-material/Close'
import PersonAddAlt from '@mui/icons-material/PersonAddAlt'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import InfoOutlined from '@mui/icons-material/InfoOutlined'
import Popover from '@mui/material/Popover'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import type { AgreementSigner } from '../../api/types'
import { FieldGrid, FormDialog, TextField, useFormSending } from '../../components/form'
import { layout, radius } from '../../theme'
import { emailProblem } from '../auth/authRules'
import { AccountSection } from '../accounts/AccountSection'
import { personLimits } from '../accounts/person'
import type { Signee } from './signees'

/** A new contact, from "Add a New Contact". It joins the account's contacts. */
export interface NewSignee {
  name: string
  email: string
  title: string | null
}

export interface SigneeSectionProps {
  id: string
  title: string
  /**
   * As on live. "agreement": up to 2 signees, either of whom can come off while one is left.
   * "packet": one signee, the utility account holder; the primary contact until changed.
   */
  kind: 'agreement' | 'packet'
  value: AgreementSigner
  onChange: (value: AgreementSigner) => void
  /** The account's primary contact first, then its contacts. */
  signees: Signee[]
  /** Adds a contact to the account. Left out, only those already on it can be picked. */
  onAddContact?: (contact: NewSignee) => Promise<void>
}

/** Who signs one of the site's documents, as cards, and whether it goes out by itself. */
export function SigneeSection({
  id,
  title,
  kind,
  value,
  onChange,
  signees,
  onAddContact,
}: SigneeSectionProps) {
  const [menu, setMenu] = useState<HTMLElement | null>(null)
  const [adding, setAdding] = useState(false)
  // Contacts added here show on their cards before the account's contacts load again.
  const [added, setAdded] = useState<Signee[]>([])
  const [about, setAbout] = useState<HTMLElement | null>(null)
  const aboutId = useId()
  const everyone = [...signees, ...added.filter((a) => !signees.some((s) => s.email === a.email))]
  const primary = signees[0]?.email
  const chosen = value.signeeEmails.map(
    (email) => everyone.find((s) => s.email === email) ?? { name: email, email, title: null },
  )
  const max = kind === 'agreement' ? 2 : 1
  const others = everyone.filter((s) => !value.signeeEmails.includes(s.email))
  const replacing = kind === 'packet'

  function pick(email: string) {
    setMenu(null)
    const signeeEmails = replacing ? [email] : [...value.signeeEmails, email]
    onChange({ ...value, signeeEmails })
  }
  const remove = (email: string) =>
    onChange({ ...value, signeeEmails: value.signeeEmails.filter((e) => e !== email) })

  return (
    <AccountSection titleOutside id={id} title={title}>
      <Popover
        open={about !== null}
        anchorEl={about}
        onClose={() => setAbout(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { id: aboutId, sx: { p: 1.5, maxWidth: layout.signeeNoteWidth } } }}
      >
        <Typography variant="body2" sx={{ mb: 1 }}>
          {kind === 'agreement'
            ? 'Up to 2 signees. Either can be taken off, as long as one is left.'
            : 'One signee: the utility account holder. It starts as the primary contact; Change picks someone else.'}
        </Typography>
        <Typography variant="body2" sx={{ mb: 1 }}>
          Auto Send Document sends this document to the signees only when the customer accepts the proposal on
          their end. The proposal then locks.
        </Typography>
        <Typography variant="body2" sx={{ mb: 1 }}>
          If the energy consultant accepts the proposal instead, the document is not sent, even with Auto Send
          Document on. The energy consultant then needs to send it manually through the system.
        </Typography>
        <Typography variant="body2">
          With Auto Send Document off, the energy consultant accepts the proposal and sends the document
          manually through the system.
        </Typography>
      </Popover>
      <Typography variant="body2" color="textSecondary">
        {kind === 'agreement' ? 'Up to 2 signees.' : 'Only 1 signee.'}
      </Typography>
      <Box
        component="ul"
        aria-label={`${title} signees`}
        sx={{
          m: 0,
          p: 0,
          listStyle: 'none',
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${layout.recordCardMinWidth}px), 1fr))`,
        }}
      >
        {chosen.map((s) => {
          // Either can come off, but someone has to sign.
          const fixed = chosen.length < 2
          return (
            <Box
              component="li"
              key={s.email}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1,
                p: 1.5,
                border: 1,
                borderColor: 'divider',
                borderRadius: `${radius.card}px`,
                bgcolor: 'st.bg',
                minWidth: 0,
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{s.name}</Typography>
                <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                  {s.email}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {[s.title || 'No title', s.email === primary && 'Primary contact']
                    .filter(Boolean)
                    .join(' · ')}
                </Typography>
              </Box>
              {replacing ? (
                <Button size="small" color="info" onClick={(event) => setMenu(event.currentTarget)}>
                  Change
                </Button>
              ) : (
                !fixed && (
                  <IconButton size="small" aria-label={`Remove ${s.name}`} onClick={() => remove(s.email)}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                )
              )}
            </Box>
          )
        })}
      </Box>
      {chosen.length < max && (
        <Button
          variant="outlined"
          startIcon={<Add />}
          onClick={(event) => setMenu(event.currentTarget)}
          sx={{ alignSelf: 'flex-start' }}
        >
          Add Signee
        </Button>
      )}
      <Menu anchorEl={menu} open={menu !== null} onClose={() => setMenu(null)}>
        {others.map((s) => (
          <MenuItem key={s.email} onClick={() => pick(s.email)}>
            <ListItemText primary={s.name} secondary={[s.email, s.title].filter(Boolean).join(' · ')} />
          </MenuItem>
        ))}
        {others.length > 0 && onAddContact && <Divider />}
        {onAddContact && (
          <MenuItem
            onClick={() => {
              setMenu(null)
              setAdding(true)
            }}
          >
            <ListItemIcon>
              <PersonAddAlt fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Add a New Contact" />
          </MenuItem>
        )}
        {others.length === 0 && !onAddContact && <MenuItem disabled>No one else on the account</MenuItem>}
      </Menu>
      {/* What Auto Send does, beside it. */}
      <Box sx={{ display: 'flex', alignItems: 'center', alignSelf: 'flex-start' }}>
        <FormControlLabel
          label="Auto Send Document Upon Customer Acceptance"
          control={
            <Checkbox
              checked={value.autoSend}
              onChange={(event) => onChange({ ...value, autoSend: event.target.checked })}
            />
          }
          sx={{ mr: 0.5 }}
        />
        <IconButton
          size="small"
          aria-label={`About Auto Send on the ${title}`}
          aria-describedby={about ? aboutId : undefined}
          onClick={(event) => setAbout(event.currentTarget)}
        >
          <InfoOutlined fontSize="small" />
        </IconButton>
      </Box>
      {adding && onAddContact && (
        // The window sits in a layer of its own, but its submit would still reach the Details form.
        <Box component="span" onSubmit={(event) => event.stopPropagation()}>
          <NewSigneeDialog
            taken={everyone.map((s) => s.email.toLowerCase())}
            onSubmit={async (contact) => {
              await onAddContact(contact)
              setAdded((list) => [...list, contact])
              pick(contact.email)
              setAdding(false)
            }}
            onClose={() => setAdding(false)}
          />
        </Box>
      )}
    </AccountSection>
  )
}

/** Name, email and title of someone new. They join the account's contacts and sign this document. */
function NewSigneeDialog({
  taken,
  onSubmit,
  onClose,
}: {
  /** Emails already on the account, lowercase. */
  taken: string[]
  onSubmit: (contact: NewSignee) => Promise<void>
  onClose: () => void
}) {
  const [values, setValues] = useState({ name: '', email: '', title: '' })
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})
  const { state, send } = useFormSending()
  const set = (key: keyof typeof values, text: string) => {
    setValues((v) => ({ ...v, [key]: text }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }
  function submit() {
    const email = values.email.trim()
    const found = {
      name: values.name.trim() ? undefined : "Enter the contact's name",
      email: !email
        ? "Enter the contact's email"
        : (emailProblem(email) ??
          (taken.includes(email.toLowerCase())
            ? "They're already on the account. Pick them instead."
            : undefined)),
    }
    setErrors(found)
    if (found.name || found.email) return
    void send(() => onSubmit({ name: values.name.trim(), email, title: values.title.trim() || null }))
  }
  return (
    <FormDialog
      title="Add a New Contact"
      description="They're added to the account's contacts and sign this document."
      submitLabel="Add Contact"
      onSubmit={submit}
      onClose={onClose}
      dirty={Boolean(values.name || values.email || values.title)}
      state={state}
      failedMessage="Couldn't add the contact. Check your connection and try again."
      size="sm"
    >
      <FieldGrid columns={2}>
        <TextField
          label="Name"
          required
          span="full"
          value={values.name}
          onChange={(event) => set('name', event.target.value)}
          error={errors.name}
          slotProps={{ htmlInput: { maxLength: personLimits.name } }}
        />
        <TextField
          label="Email"
          required
          type="email"
          value={values.email}
          onChange={(event) => set('email', event.target.value)}
          error={errors.email}
          slotProps={{ htmlInput: { maxLength: personLimits.email } }}
        />
        <TextField
          label="Title"
          value={values.title}
          onChange={(event) => set('title', event.target.value)}
          slotProps={{ htmlInput: { maxLength: personLimits.company } }}
        />
      </FieldGrid>
    </FormDialog>
  )
}
