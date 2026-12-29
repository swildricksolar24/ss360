import Add from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import type { Account, AccountSource, NewAccount } from '../../api/types'
import {
  ConditionalField,
  FieldGrid,
  FormSection,
  SearchSelectField,
  SelectField,
  TextField,
} from '../../components/form'
import { accountPath } from '../../lib/paths'
import { findDuplicate, maxReferredBy, sources, type AccountForm } from './newAccount'
import { personLimits, type PersonErrors } from './person'
import { BusinessFields } from './PersonFields'
import { PhoneFields } from './PhoneFields'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))
const sourceOptions = toOptions(sources)
const roles = toOptions(['Homeowner', 'Agent'])

export interface CustomerFieldsProps {
  values: AccountForm
  errors: PersonErrors
  set: (change: Partial<AccountForm>) => void
  /** For names to suggest under Referred By, and to spot a customer who already has an account. */
  accounts: readonly Account[]
  /** Who else can look after the account. */
  reps: readonly string[]
  /** The person signed in. An empty Account Rep means them. */
  me: string
  /** The account being edited, which isn't a duplicate of itself. */
  accountNumber?: string
}

/**
 * What Add Account asks about the customer, and Edit Account changes: who they are and how to reach
 * them, then the lead (role, source, who referred them, the rep and the business).
 */
export function CustomerFields({
  values,
  errors,
  set,
  accounts,
  reps,
  me,
  accountNumber,
}: CustomerFieldsProps) {
  const [copies, setCopies] = useState({ cc: values.cc !== '', bcc: values.bcc !== '' })
  const [changingRep, setChangingRep] = useState(false)
  const duplicate = findDuplicate(
    accounts.filter((a) => a.accountNumber !== accountNumber),
    values,
  )
  const rep = values.accountRep || me
  const text = (field: 'name' | 'email' | 'cc' | 'bcc') => ({
    value: values[field],
    onChange: (event: { target: { value: string } }) => set({ [field]: event.target.value }),
    error: errors[field],
    // Autofill would offer the dealer's own details, not the customer's.
    autoComplete: 'off',
    slotProps: { htmlInput: { maxLength: personLimits[field] } },
  })
  return (
    <>
      <FormSection title="Customer" headingLevel={3}>
        <FieldGrid columns={2}>
          <TextField {...text('name')} label="Legal Name" required autoFocus span="full" />
          <TextField {...text('email')} label="Email" type="email" required span="full" />
        </FieldGrid>
        {(['cc', 'bcc'] as const).map(
          (field) =>
            copies[field] && (
              <Box
                key={field}
                sx={{
                  display: 'grid',
                  gap: 1,
                  gridTemplateColumns: 'minmax(0, 1fr) auto',
                  alignItems: 'start',
                }}
              >
                <TextField
                  {...text(field)}
                  label={field.toUpperCase()}
                  autoFocus
                  helperText="Put a comma between emails."
                />
                <IconButton
                  aria-label={`Remove ${field.toUpperCase()}`}
                  onClick={() => {
                    set({ [field]: '' })
                    setCopies((c) => ({ ...c, [field]: false }))
                  }}
                  // Level with the input, under its label.
                  sx={{ mt: 3.5 }}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Box>
            ),
        )}
        <PhoneFields
          inline
          phones={values.phones}
          primary={values.primaryPhone}
          onChange={(phones, primaryPhone) => set({ phones, primaryPhone })}
          errors={errors.phones}
          actions={(['cc', 'bcc'] as const).map(
            (field) =>
              !copies[field] && (
                <Button
                  key={field}
                  size="small"
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={() => setCopies((c) => ({ ...c, [field]: true }))}
                >
                  Add {field.toUpperCase()}
                </Button>
              ),
          )}
        />
        {duplicate && (
          <Alert
            severity="warning"
            action={
              <Button
                color="inherit"
                size="small"
                component={RouterLink}
                to={accountPath(duplicate.accountNumber, 'details')}
              >
                Open Account
              </Button>
            }
          >
            {duplicate.name} (account {duplicate.accountNumber}) has this email or phone. They may already be
            a customer.
          </Alert>
        )}
      </FormSection>

      <FormSection title="Lead" headingLevel={3}>
        <FieldGrid columns={2}>
          <SelectField
            label="Role"
            required
            options={roles}
            value={values.role}
            onChange={(role) => set({ role: role as NewAccount['role'] })}
          />
          <SelectField
            label="Source"
            required
            options={sourceOptions}
            value={values.source}
            onChange={(source) => set({ source: source as AccountSource })}
          />
          <ConditionalField value={values.source} showWhen="Referral">
            <SearchSelectField
              label="Referred By"
              options={[...new Set(accounts.map((a) => a.name))].sort()}
              value={values.referredBy}
              onChange={(referredBy) => set({ referredBy })}
              allowNew
              maxLength={maxReferredBy}
              helperText="Pick someone you know, or type a new name."
            />
          </ConditionalField>
          {changingRep ? (
            <SelectField
              label="Account Rep"
              required
              options={toOptions([...new Set([me, ...reps])].sort())}
              value={values.accountRep || me}
              onChange={(rep) => set({ accountRep: rep === me ? '' : rep })}
            />
          ) : (
            <Box
              sx={{
                gridColumn: '1 / -1',
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                // The icon sits close to the name, as the edit icon does beside an account's status.
                gap: 0.5,
              }}
            >
              <Typography variant="body2" color="textSecondary">
                Account Rep:
              </Typography>
              <Typography variant="body2" component="strong">
                {rep}
                {rep === me && ' (You)'}
              </Typography>
              <Tooltip title="Change Rep">
                <IconButton aria-label="Change Rep" size="small" onClick={() => setChangingRep(true)}>
                  <EditOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </FieldGrid>
        <BusinessFields values={values} onChange={set} />
      </FormSection>
    </>
  )
}
