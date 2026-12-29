import CloseIcon from '@mui/icons-material/Close'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Drawer from '@mui/material/Drawer'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useId, useState, type ReactNode } from 'react'
import type { AccountRecordTab } from '../../api/accounts'
import type { AccountFile, AccountNote, ActivityEntry, Contact, Referral } from '../../api/types'
import { ConfirmDialog, StatusChip, TableLink } from '../../components/data'
import { TextField, useFormSending } from '../../components/form'
import { formatDate, formatDateTime } from '../../lib/format'
import { proposalPath } from '../../lib/paths'
import { layout, shadow } from '../../theme'
import { emailProblem } from '../auth/authRules'
import { personLimits } from './person'

/** What can be done to a record from its panel. Left out, the panel only shows it. */
export interface RecordActions {
  change: (tab: 'notes' | 'contacts', id: string, change: object) => Promise<void>
  remove: (tab: AccountRecordTab, id: string) => Promise<void>
}

/** The live portal's limit on a note. */
const maxNote = 2400

/** The last record given, so the panel keeps showing it while it slides away. */
function useLast<T>(record: T | undefined) {
  const [last, setLast] = useState(record)
  if (record !== undefined && record !== last) setLast(record)
  return last
}

interface PanelProps {
  open: boolean
  title: string
  /** e.g. "Contact", over the title. */
  kind: string
  onClose: () => void
  /** Buttons at the bottom. */
  actions?: ReactNode
  children: ReactNode
}

/** A record of the account's slid in from the right, with everything kept about it. */
function Panel({ open, title, kind, onClose, actions, children }: PanelProps) {
  const titleId = useId()
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': titleId,
          sx: {
            width: { xs: '100%', sm: layout.sidePanelWidth },
            boxShadow: shadow.panel,
            backgroundImage: 'none',
          },
        },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-start', pl: 2.5, pr: 1.5, pt: 2, pb: 1, gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="overline" component="p" sx={{ color: 'text.secondary' }}>
            {kind}
          </Typography>
          <Typography id={titleId} variant="h2" sx={{ overflowWrap: 'anywhere' }}>
            {title}
          </Typography>
        </Box>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <Box sx={{ flex: 1, overflowY: 'auto', px: 2.5, pb: 2.5 }}>{children}</Box>
      {actions && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            px: 2.5,
            py: 2,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          {actions}
        </Box>
      )}
    </Drawer>
  )
}

/** Label over value, one under the other. An empty value says "Not given". */
function Facts({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <Box component="dl" sx={{ m: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
      {items.map(([label, value]) => {
        const missing = value === '' || value === null || value === undefined
        return (
          <Box key={label}>
            <Box component="dt" sx={{ typography: 'subtitle2', color: 'text.secondary', mb: 0.25 }}>
              {label}
            </Box>
            <Box
              component="dd"
              sx={{
                m: 0,
                overflowWrap: 'anywhere',
                whiteSpace: 'pre-line',
                color: missing ? 'text.secondary' : undefined,
              }}
            >
              {missing ? 'Not given' : value}
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}

/** Delete, after asking. */
function DeleteButton({
  what,
  onDelete,
  onDone,
}: {
  what: string
  onDelete: () => Promise<void>
  onDone: () => void
}) {
  const [asking, setAsking] = useState(false)
  return (
    <>
      <Button color="error" variant="outlined" onClick={() => setAsking(true)} sx={{ ml: 'auto' }}>
        Delete
      </Button>
      {asking && (
        <ConfirmDialog
          title={`Delete this ${what}?`}
          confirmLabel={`Delete ${what}`}
          failedMessage={`Couldn't delete the ${what}. Check your connection and try again.`}
          onConfirm={async () => {
            await onDelete()
            onDone()
          }}
          onClose={() => setAsking(false)}
        >
          It comes off the account for everyone. This can't be undone.
        </ConfirmDialog>
      )}
    </>
  )
}

/** Save and Cancel under a form in the panel, with what went wrong. */
function EditActions({ busy, failed, onCancel }: { busy: boolean; failed: boolean; onCancel: () => void }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {failed && <Alert severity="error">Couldn't save. Check your connection and try again.</Alert>}
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button type="submit" variant="contained" loading={busy}>
          Save
        </Button>
        <Button variant="outlined" onClick={onCancel}>
          Cancel
        </Button>
      </Box>
    </Box>
  )
}

interface RecordPanelProps<T> {
  /** The record to show. Left out, the panel is closed. */
  record: T | undefined
  onClose: () => void
  actions?: RecordActions
}

export function FilePanel({
  record,
  onClose,
  actions,
  onDownload,
}: RecordPanelProps<AccountFile> & { onDownload: () => void }) {
  const file = useLast(record)
  if (!file) return null
  return (
    <Panel
      open={Boolean(record)}
      kind="File"
      title={file.name}
      onClose={onClose}
      actions={
        <>
          <Button variant="contained" onClick={onDownload}>
            Download
          </Button>
          {actions && (
            <DeleteButton what="file" onDelete={() => actions.remove('files', file.id)} onDone={onClose} />
          )}
        </>
      }
    >
      <Facts
        items={[
          ['Type', file.type],
          ['Date', formatDate(file.date)],
        ]}
      />
    </Panel>
  )
}

export function NotePanel({
  record,
  onClose,
  actions,
  accountNumber,
}: RecordPanelProps<AccountNote> & { accountNumber: string }) {
  const note = useLast(record)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [pinned, setPinned] = useState(false)
  const [error, setError] = useState<string>()
  const { state, send, reset } = useFormSending()
  if (!note) return null
  const close = () => {
    setEditing(false)
    onClose()
  }
  function edit() {
    setText(note!.note)
    setPinned(note!.pinned === true)
    setError(undefined)
    reset()
    setEditing(true)
  }
  async function save() {
    if (!text.trim()) return setError('Enter the note')
    if (await send(() => actions!.change('notes', note!.id, { note: text.trim(), pinned }))) setEditing(false)
  }
  return (
    <Panel
      open={Boolean(record)}
      kind="Note"
      title={`${note.type} note`}
      onClose={close}
      actions={
        actions &&
        !editing && (
          <>
            <Button variant="contained" onClick={edit}>
              Edit
            </Button>
            <DeleteButton what="note" onDelete={() => actions.remove('notes', note.id)} onDone={close} />
          </>
        )
      }
    >
      {editing ? (
        <Box
          component="form"
          noValidate
          aria-label="Edit note"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
          sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          <TextField
            label="Note"
            required
            multiline
            minRows={5}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setError(undefined)
            }}
            error={error}
            helperText={`${text.length} of ${maxNote} characters`}
            slotProps={{ htmlInput: { maxLength: maxNote } }}
          />
          <FormControlLabel
            label="Pin to the top of the notes"
            control={<Checkbox checked={pinned} onChange={(event) => setPinned(event.target.checked)} />}
          />
          <EditActions
            busy={state === 'sending'}
            failed={state === 'failed'}
            onCancel={() => setEditing(false)}
          />
        </Box>
      ) : (
        <Facts
          items={[
            ['Note', note.note],
            ['Type', <StatusChip key="type" label={note.type} />],
            [
              'Proposal #',
              note.proposalNumber && (
                <TableLink to={proposalPath({ accountNumber, proposalNumber: note.proposalNumber })}>
                  {note.proposalNumber}
                </TableLink>
              ),
            ],
            ['Pinned', note.pinned ? 'Yes, at the top of the notes' : 'No'],
            ['Created by', note.createdBy],
            ['Modified On', formatDateTime(note.modifiedOn)],
          ]}
        />
      )}
    </Panel>
  )
}

export function ActivityPanel({ record, onClose }: RecordPanelProps<ActivityEntry>) {
  const entry = useLast(record)
  if (!entry) return null
  return (
    <Panel open={Boolean(record)} kind="Activity" title={entry.activity} onClose={onClose}>
      <Facts
        items={[
          ['Modified By', entry.modifiedBy],
          ['Modified On', formatDateTime(entry.modifiedOn)],
        ]}
      />
    </Panel>
  )
}

type ContactForm = Record<'name' | 'email' | 'phone' | 'title', string>

/** Someone to reach, as a phone link and an email link. */
const reach = (phone: string, email: string) =>
  [
    ['Email', email && <Link href={`mailto:${email}`}>{email}</Link>],
    ['Phone', phone && <Link href={`tel:${phone.replace(/\D/g, '')}`}>{phone}</Link>],
  ] as [string, ReactNode][]

export function ContactPanel({ record, onClose, actions }: RecordPanelProps<Contact>) {
  const contact = useLast(record)
  const [form, setForm] = useState<ContactForm | null>(null)
  const [errors, setErrors] = useState<Partial<ContactForm>>({})
  const { state, send, reset } = useFormSending()
  if (!contact) return null
  const close = () => {
    setForm(null)
    onClose()
  }
  function edit() {
    const { name, email, phone, title } = contact!
    setForm({ name, email, phone, title: title ?? '' })
    setErrors({})
    reset()
  }
  async function save() {
    if (!form) return
    const found: Partial<ContactForm> = {
      name: form.name.trim() ? undefined : "Enter the contact's name",
      email: form.email.trim() ? emailProblem(form.email.trim()) : "Enter the contact's email",
    }
    setErrors(found)
    if (found.name || found.email) return
    const change = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      title: form.title.trim() || null,
    }
    if (await send(() => actions!.change('contacts', contact!.id, change))) setForm(null)
  }
  const field = (key: keyof ContactForm, label: string, max: number, required = false) => (
    <TextField
      label={label}
      required={required}
      value={form![key]}
      onChange={(event) => {
        setForm({ ...form!, [key]: event.target.value })
        setErrors({ ...errors, [key]: undefined })
      }}
      error={errors[key]}
      slotProps={{ htmlInput: { maxLength: max } }}
    />
  )
  return (
    <Panel
      open={Boolean(record)}
      kind="Contact"
      title={contact.name}
      onClose={close}
      actions={
        actions &&
        !form && (
          <>
            <Button variant="contained" onClick={edit}>
              Edit
            </Button>
            <DeleteButton
              what="contact"
              onDelete={() => actions.remove('contacts', contact.id)}
              onDone={close}
            />
          </>
        )
      }
    >
      {form ? (
        <Box
          component="form"
          noValidate
          aria-label="Edit contact"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
          sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          {field('name', 'Name', personLimits.name, true)}
          {field('email', 'Email', personLimits.email, true)}
          {field('phone', 'Phone', 20)}
          {field('title', 'Title', personLimits.company)}
          <EditActions
            busy={state === 'sending'}
            failed={state === 'failed'}
            onCancel={() => setForm(null)}
          />
        </Box>
      ) : (
        <Facts
          items={[
            ...reach(contact.phone, contact.email),
            ['Title', contact.title],
            ['Modified', formatDate(contact.modified)],
          ]}
        />
      )}
    </Panel>
  )
}

export function ReferralPanel({ record, onClose, actions }: RecordPanelProps<Referral>) {
  const referral = useLast(record)
  if (!referral) return null
  return (
    <Panel
      open={Boolean(record)}
      kind="Referral"
      title={referral.name}
      onClose={onClose}
      actions={
        actions && (
          <DeleteButton
            what="referral"
            onDelete={() => actions.remove('referrals', referral.id)}
            onDone={onClose}
          />
        )
      }
    >
      <Facts
        items={[
          ...reach(referral.phone, referral.email),
          ['Relation', referral.relation],
          ['Type', referral.type],
          ['Modified', formatDate(referral.modified)],
        ]}
      />
    </Panel>
  )
}
