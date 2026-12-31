import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { NewCustomer } from '../../api/accounts'
import type { FindUtilities } from '../../api/sites'
import type { Account, NewSite, SiteType } from '../../api/types'
import {
  ConditionalField,
  FieldGrid,
  FormDialog,
  FormSection,
  RadioCards,
  SegmentedField,
  SelectField,
  TextField,
  useFormSending,
} from '../../components/form'
import { formatPhone } from '../../lib/phone'
import { usStates } from '../../lib/usStates'
import { radius } from '../../theme'
import { MapPreview } from '../sites/MapPreview'
import { useSiteForm } from '../sites/siteForm'
import { siteLimits } from '../sites/siteLimits'
import { UsageFields, UtilityFields } from '../sites/UtilityFields'
import { accountErrors, accountFromForm, emptyAccount } from './newAccount'
import { personLimits } from './person'
import { CustomerFields } from './CustomerFields'
import { usePersonForm } from './usePersonForm'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))
const stateOptions = toOptions(usStates)
const siteTypes = toOptions(['Residential', 'Commercial'])
const periods = [
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Annual', label: 'Annual' },
] as const
const steps = ['Customer', 'Property (Optional)'] as const

export interface AddAccountDialogProps {
  /** For names to suggest under Referred By, and to spot a customer who already has an account. */
  accounts: readonly Account[]
  /** Who else can look after the account. */
  reps: readonly string[]
  /** The person adding the account: its rep unless they hand it to someone else. */
  me: string
  findUtilities: FindUtilities
  /** Saves the account, its site and its note. The window stays open, with an error, if this fails. */
  onCreate: (customer: NewCustomer) => Promise<void>
  onClose: () => void
}

/**
 * Adds a customer and, if they like, their first property, in two short steps in one window. Only the
 * name and email are required. The property can be left blank and added from the account later, but
 * once any of it is filled in, its address is needed too.
 */
export function AddAccountDialog({
  accounts,
  reps,
  me,
  findUtilities,
  onCreate,
  onClose,
}: AddAccountDialogProps) {
  const { values, errors, setErrors, set, dirty } = usePersonForm(emptyAccount)
  const site = useSiteForm(findUtilities, { addressOnly: true })
  const [step, setStep] = useState(0)
  const [reached, setReached] = useState(0)
  const { state, send } = useFormSending()

  function customerOk() {
    const found = accountErrors(values)
    setErrors(found)
    return Object.keys(found).length === 0
  }
  function go(to: number) {
    // Moving on checks the customer first, from the button or the step line.
    if (to > step && !customerOk()) return
    setStep(to)
    setReached((r) => Math.max(r, to))
  }
  /** From either step. A blank property is left out; a started one must be whole. */
  function create() {
    if (!customerOk()) return setStep(0)
    if (!site.blank && !site.validate()) return go(1)
    void send(() =>
      onCreate({
        account: accountFromForm(values),
        site: site.blank ? null : site.toSite(),
        note: values.notes,
      }),
    )
  }
  function submit() {
    if (step === 0) return go(1)
    create()
  }

  const firstPhone = values.phones.find((p) => p.number.trim())
  const { address, city, state: usState, zip } = site.values
  const started = !site.blank
  // Something about the property was filled in, but not where it is.
  const noAddress =
    started && Object.values(site.errors).some(Boolean) && !address.trim() && !city.trim() && !zip.trim()
  const placed =
    address.trim() && city.trim()
      ? `${address.trim()}, ${city.trim()}${usState ? `, ${usState}` : ''} ${zip}`.trim()
      : ''
  const siteText = (field: 'address' | 'unit' | 'city' | 'zip' | 'companyName' | 'siteName') => ({
    value: site.values[field],
    onChange: (event: { target: { value: string } }) => site.set(field, event.target.value),
    error: site.errors[field],
    autoComplete: 'off',
    slotProps: { htmlInput: { maxLength: siteLimits[field] } },
  })

  return (
    <FormDialog
      title="Add Account"
      steps={{ labels: steps, active: step, reached, onPick: go }}
      submitLabel={step === 0 ? 'Next' : 'Create Account'}
      onSubmit={submit}
      secondary={
        step === 0
          ? { label: 'Create Account', onSubmit: create }
          : { label: 'Back', onSubmit: () => setStep(0) }
      }
      onClose={onClose}
      dirty={dirty || site.dirty}
      state={state}
      failedMessage="Couldn't add the account. Check your connection and try again."
    >
      {step === 0 ? (
        <>
          <CustomerFields values={values} errors={errors} set={set} accounts={accounts} reps={reps} me={me} />

          <FormSection title="Notes" headingLevel={3}>
            <TextField
              label="Notes"
              multiline
              minRows={3}
              value={values.notes}
              onChange={(event) => set({ notes: event.target.value })}
              helperText="Saved as the account's first note."
              slotProps={{ htmlInput: { maxLength: personLimits.notes } }}
            />
          </FormSection>
        </>
      ) : (
        <>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              px: 2,
              py: 1.5,
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: `${radius.card}px`,
            }}
          >
            <Typography sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
              <Box component="strong">{values.name.trim()}</Box>
              {` · ${values.email.trim()}`}
              {firstPhone && ` · ${formatPhone(firstPhone.number)}`}
            </Typography>
            <Link component="button" type="button" onClick={() => setStep(0)} aria-label="Edit customer">
              Edit
            </Link>
          </Box>

          {/* Autofill is off: it would offer the dealer's own address, not the customer's. */}
          <FormSection title="Property Details" headingLevel={3}>
            {noAddress && (
              <Alert
                severity="info"
                action={
                  <Button color="inherit" size="small" onClick={site.clear}>
                    Clear Property
                  </Button>
                }
              >
                Add the address to keep this property, or clear it and add the site later.
              </Alert>
            )}
            <FieldGrid>
              <RadioCards
                label="Site Type"
                name="siteType"
                required
                options={siteTypes}
                value={site.values.type}
                onChange={(value) => site.set('type', value as SiteType)}
                span="full"
              />
              <ConditionalField value={site.values.type} showWhen="Commercial">
                <TextField {...siteText('companyName')} label="Site Company Name" required span="full" />
              </ConditionalField>
              {/* The dealer's own name for it, e.g. "Lake House". It can be changed on the Address card later. */}
              <TextField {...siteText('siteName')} label="Site Name" span="full" />
              <TextField {...siteText('address')} label="Address" required={started} autoFocus span={2} />
              <TextField {...siteText('unit')} label="Unit #" />
              <TextField {...siteText('city')} label="City" required={started} />
              <SelectField
                label="State"
                required={started}
                options={stateOptions}
                value={site.values.state}
                onChange={(value) => site.set('state', value)}
                error={site.errors.state}
              />
              <TextField
                {...siteText('zip')}
                label="Zip"
                required={started}
                slotProps={{ htmlInput: { maxLength: siteLimits.zip, inputMode: 'numeric' } }}
              />
            </FieldGrid>
            <MapPreview address={placed} />
          </FormSection>

          <FormSection
            title="Utility Info"
            headingLevel={3}
            description="Add what you know now. The rest can wait."
          >
            <FieldGrid columns={2}>
              <UtilityFields
                optional
                choice={site.choice}
                onUtility={(value) => site.set('utility', value)}
                onRatePlan={(value) => site.set('ratePlan', value)}
                ratePlanError={site.errors.ratePlan}
              />
            </FieldGrid>
            {/* One row: how often the bill comes, the bill, and the usage. */}
            <FieldGrid>
              <SegmentedField
                label="Usage Period"
                options={periods}
                value={site.values.usagePeriod}
                onChange={(value: NewSite['usagePeriod']) => site.set('usagePeriod', value)}
              />
              <UsageFields
                utility={site.choice.utility}
                energyBill={site.values.energyBill}
                usageKwh={site.values.usageKwh}
                onEnergyBill={(value) => site.set('energyBill', value)}
                onUsageKwh={(value) => site.set('usageKwh', value)}
                errors={site.errors}
              />
            </FieldGrid>
          </FormSection>
        </>
      )}
    </FormDialog>
  )
}
