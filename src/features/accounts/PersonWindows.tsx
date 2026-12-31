import CloseIcon from '@mui/icons-material/Close'
import EmailOutlined from '@mui/icons-material/EmailOutlined'
import OpenInNew from '@mui/icons-material/OpenInNew'
import PhoneOutlined from '@mui/icons-material/PhoneOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useId, useState, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import { useAccounts } from '../../api/accounts'
import type { Contact, Referral } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import { FieldGrid, SelectField, TextField, useFormSending } from '../../components/form'
import { formatDate } from '../../lib/format'
import { accountPath } from '../../lib/paths'
import { emailProblem } from '../auth/authRules'
import type { RecordActions } from './AccountRecordPanel'
import { personLimits } from './person'

/** A contact's or referral's own account, found by email or name, if they have one. */
function useOwnAccount(person: { name: string; email: string }, from: string) {
  const email = person.email.trim().toLowerCase()
  const name = person.name.trim().toLowerCase()
  return useAccounts().data?.find(
    (a) =>
      a.accountNumber !== from &&
      ((email && a.email?.toLowerCase() === email) || a.name.toLowerCase() === name),
  )
}

interface PersonWindowProps<
  T extends { id: string; name: string; email: string; phone: string; modified: string },
> {
  kind: 'Contact' | 'Referral'
  record: T
  /** The account it's on, so its own account isn't this one. */
  accountNumber: string
  /** Changes and deletes it. Left out, the window only shows it. */
  actions?: RecordActions
  onClose: () => void
  /** The fields, already holding the record's values. */
  fields: (draft: T, set: (change: Partial<T>) => void, errors: Partial<Record<keyof T, string>>) => ReactNode
  /** What's wrong with the draft. Empty when it can be saved. */
  check: (draft: T) => Partial<Record<keyof T, string>>
  /** What Save sends. */
  change: (draft: T) => object
  /** Shown instead of the fields when it can't be changed. */
  facts: [label: string, value: ReactNode][]
}

/**
 * A contact or referral in a window, ready to change: its fields filled in, Save, Delete, and a way to
 * their own account when they have one.
 */
function PersonWindow<
  T extends { id: string; name: string; email: string; phone: string; modified: string },
>({ kind, record, accountNumber, actions, onClose, fields, check, change, facts }: PersonWindowProps<T>) {
  const titleId = useId()
  const [draft, setDraft] = useState(record)
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({})
  const [deleting, setDeleting] = useState(false)
  const { state, send, reset } = useFormSending()
  const own = useOwnAccount(record, accountNumber)
  const tab = kind === 'Contact' ? 'contacts' : 'referrals'
  const what = kind.toLowerCase()
  const dirty = JSON.stringify(change(draft)) !== JSON.stringify(change(record))

  async function save() {
    const found = check(draft)
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    await send(() => actions!.change(tab, record.id, change(draft)))
  }

  return (
    <>
      <Dialog open onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="sm">
        <Box
          component="form"
          noValidate
          aria-labelledby={titleId}
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            if (dirty) void save()
            else onClose()
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, px: 2.5, pt: 2, pb: 1 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="overline" component="p" sx={{ color: 'text.secondary' }}>
                {kind}
              </Typography>
              <Typography id={titleId} variant="h2" sx={{ overflowWrap: 'anywhere' }}>
                {record.name}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 0.5 }}>
                {record.email && (
                  <Link
                    href={`mailto:${record.email}`}
                    sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
                  >
                    <EmailOutlined fontSize="small" aria-hidden />
                    {record.email}
                  </Link>
                )}
                {record.phone && (
                  <Link
                    href={`tel:${record.phone.replace(/\D/g, '')}`}
                    sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
                  >
                    <PhoneOutlined fontSize="small" aria-hidden />
                    {record.phone}
                  </Link>
                )}
              </Box>
            </Box>
            {own && (
              <Button
                component={RouterLink}
                to={accountPath(own.accountNumber, 'details')}
                variant="outlined"
                startIcon={<OpenInNew />}
                aria-label={`Open ${own.name}'s account`}
              >
                Open Account
              </Button>
            )}
            <IconButton aria-label="Close" onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Box sx={{ px: 2.5, py: 1.5 }}>
            {actions ? (
              <FieldGrid columns={2}>
                {fields(
                  draft,
                  (next) => {
                    setDraft({ ...draft, ...next })
                    setErrors({})
                    reset()
                  },
                  errors,
                )}
              </FieldGrid>
            ) : (
              <Box
                component="dl"
                sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 3, rowGap: 1 }}
              >
                {facts.map(([label, value]) => (
                  <Box key={label} sx={{ display: 'contents' }}>
                    <Box component="dt" sx={{ typography: 'subtitle2', color: 'text.secondary' }}>
                      {label}
                    </Box>
                    <Box component="dd" sx={{ m: 0 }}>
                      {value || 'Not given'}
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
            {state === 'failed' && (
              <Alert severity="error" sx={{ mt: 2 }}>
                Couldn't save the {what}. Check your connection and try again.
              </Alert>
            )}
            <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
              Modified {formatDate(record.modified)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2.5, pt: 1.5, pb: 2 }}>
            {actions && (
              <Button variant="contained" color="error" onClick={() => setDeleting(true)}>
                Delete
              </Button>
            )}
            <Box sx={{ flex: 1 }} />
            {dirty && (
              <Button
                variant="outlined"
                onClick={() => {
                  setDraft(record)
                  setErrors({})
                  reset()
                }}
              >
                Undo Changes
              </Button>
            )}
            <Button type="submit" variant="contained" loading={state === 'sending'}>
              {dirty ? 'Save' : 'Done'}
            </Button>
          </Box>
        </Box>
      </Dialog>
      {deleting && actions && (
        <ConfirmDialog
          title={`Delete this ${what}?`}
          confirmLabel={`Delete ${what}`}
          failedMessage={`Couldn't delete the ${what}. Check your connection and try again.`}
          onConfirm={async () => {
            await actions.remove(tab, record.id)
            setDeleting(false)
            onClose()
          }}
          onClose={() => setDeleting(false)}
        >
          It comes off the account for everyone. This can't be undone.
        </ConfirmDialog>
      )}
    </>
  )
}

interface RecordWindowProps<T> {
  record: T | undefined
  accountNumber: string
  actions?: RecordActions
  onClose: () => void
}

const text = <T,>(
  draft: T,
  set: (change: Partial<T>) => void,
  errors: Partial<Record<keyof T, string>>,
  key: keyof T & string,
  label: string,
  max: number,
  required = false,
) => (
  <TextField
    key={key}
    label={label}
    required={required}
    value={(draft[key] as string | null | undefined) ?? ''}
    onChange={(event) => set({ [key]: event.target.value } as Partial<T>)}
    error={errors[key]}
    slotProps={{ htmlInput: { maxLength: max } }}
  />
)

/** One of an account's contacts, ready to change. */
export function ContactWindow({ record, accountNumber, actions, onClose }: RecordWindowProps<Contact>) {
  if (!record) return null
  return (
    <PersonWindow
      key={record.id}
      kind="Contact"
      record={{ ...record, title: record.title ?? '' }}
      accountNumber={accountNumber}
      actions={actions}
      onClose={onClose}
      fields={(draft, set, errors) => [
        text(draft, set, errors, 'name', 'Name', personLimits.name, true),
        text(draft, set, errors, 'email', 'Email', personLimits.email, true),
        text(draft, set, errors, 'phone', 'Phone', 20),
        text(draft, set, errors, 'title', 'Title', personLimits.company),
      ]}
      check={(draft) => ({
        name: draft.name.trim() ? undefined : "Enter the contact's name",
        email: draft.email.trim() ? emailProblem(draft.email.trim()) : "Enter the contact's email",
      })}
      change={(draft) => ({
        name: draft.name.trim(),
        email: draft.email.trim(),
        phone: draft.phone.trim(),
        title: draft.title?.trim() || null,
      })}
      facts={[['Title', record.title]]}
    />
  )
}

const relations = ['Brother', 'Father', 'Friend', 'Mother'] as const
const referralTypes = ['Homeowner', 'Agent'] as const

/** One of an account's referrals, ready to change. */
export function ReferralWindow({ record, accountNumber, actions, onClose }: RecordWindowProps<Referral>) {
  if (!record) return null
  return (
    <PersonWindow
      key={record.id}
      kind="Referral"
      record={record}
      accountNumber={accountNumber}
      actions={actions}
      onClose={onClose}
      fields={(draft, set, errors) => [
        text(draft, set, errors, 'name', 'Name', personLimits.name, true),
        text(draft, set, errors, 'email', 'Email', personLimits.email),
        text(draft, set, errors, 'phone', 'Phone', 20),
        <SelectField
          key="relation"
          label="Relation"
          options={[{ value: '', label: 'Not given' }, ...relations.map((r) => ({ value: r, label: r }))]}
          value={draft.relation ?? ''}
          onChange={(value) => set({ relation: (value || null) as Referral['relation'] })}
        />,
        <SelectField
          key="type"
          label="Type"
          options={[
            { value: '', label: 'Not known yet' },
            ...referralTypes.map((t) => ({ value: t, label: t })),
          ]}
          value={draft.type ?? ''}
          onChange={(value) => set({ type: (value || null) as Referral['type'] })}
        />,
      ]}
      check={(draft) => ({
        name: draft.name.trim() ? undefined : "Enter the referral's name",
        email: draft.email.trim() ? emailProblem(draft.email.trim()) : undefined,
      })}
      change={(draft) => ({
        name: draft.name.trim(),
        email: draft.email.trim(),
        phone: draft.phone.trim(),
        relation: draft.relation,
        type: draft.type,
      })}
      facts={[
        ['Relation', record.relation],
        ['Type', record.type],
      ]}
    />
  )
}
