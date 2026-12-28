import Add from '@mui/icons-material/Add'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Step from '@mui/material/Step'
import StepButton from '@mui/material/StepButton'
import Stepper from '@mui/material/Stepper'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import type { NewCustomer } from '../../api/accounts'
import type { FindUtilities } from '../../api/sites'
import type { Account, AccountSource, BestTime, ContactMethod, NewAccount, Site } from '../../api/types'
import {
  ConditionalField,
  FieldGrid,
  FormActions,
  FormPage,
  FormSection,
  RadioCards,
  SearchSelectField,
  SelectField,
  TextField,
  useFormSending,
  useUnsavedChanges,
} from '../../components/form'
import { visuallyHiddenSx } from '../../components/form/fieldLayout'
import { formatDollars } from '../../lib/format'
import { formatPhone } from '../../lib/phone'
import { accountPath } from '../../lib/paths'
import { useSiteForm, type SiteForm } from '../sites/siteForm'
import { SiteFields } from '../sites/SiteFields'
import {
  accountErrors,
  accountFromForm,
  emptyAccount,
  findDuplicate,
  maxReferredBy,
  sources,
  type AccountForm,
} from './newAccount'
import { personLimits, smsOn } from './person'
import { BusinessFields } from './PersonFields'
import { PhoneFields } from './PhoneFields'
import { usePersonForm } from './usePersonForm'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))
const sourceOptions = toOptions(sources)
const roles = [
  { value: 'Homeowner', label: 'Homeowner', description: 'Owns the home or building.' },
  { value: 'Agent', label: 'Agent', description: 'Acts for the owner, like a realtor.' },
]
// The selects can't show an empty value, so "none" and "any" stand for no answer.
const contactMethods = [{ value: 'none', label: 'No preference' }, ...toOptions(['Call', 'Text', 'Email'])]
const bestTimes = [{ value: 'any', label: 'Any time' }, ...toOptions(['Morning', 'Afternoon', 'Evening'])]
const whenOptions = [
  { value: 'now', label: 'Now', description: 'Its address, utility and usage, ready for a proposal.' },
  { value: 'later', label: 'Later', description: 'Add it from the account page when you have it.' },
]

const steps = ['Customer', 'Site', 'Review'] as const

export interface NewAccountViewProps {
  /** For names to suggest under Referred By, and to spot a customer who already has an account. */
  accounts: readonly Account[]
  /** Who can look after the account. */
  reps: readonly string[]
  /** The person adding the account: its rep unless another is picked. */
  me: string
  findUtilities: FindUtilities
  /** Saves it all. The page stays, with an error, if this fails. */
  onCreate: (customer: NewCustomer) => Promise<{ account: Account; site: Site | null }>
  /** Where Cancel goes. */
  backTo: string
}

/**
 * Adds a customer in three steps: who they are and how they came in, their first site (or later), and a
 * review. Replaces the Add New Account and Add New Site windows, which asked the same in two goes.
 */
export function NewAccountView({ accounts, reps, me, findUtilities, onCreate, backTo }: NewAccountViewProps) {
  const { values, errors, setErrors, set, dirty } = usePersonForm(emptyAccount)
  const site = useSiteForm(findUtilities)
  const [siteLater, setSiteLater] = useState(false)
  const [step, setStep] = useState(0)
  const [reached, setReached] = useState(0)
  const [moreEmails, setMoreEmails] = useState(false)
  const { state: sending, send } = useFormSending()
  const navigate = useNavigate()
  const root = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const made = useRef<{ account: Account; site: Site | null }>(null)
  const moved = useRef(false)
  const unsaved = useUnsavedChanges({
    dirty: dirty || site.dirty,
    saving: sending === 'sending',
    save,
    form: root,
  })

  // A new step starts from the top, with its name read out.
  useEffect(() => {
    if (!moved.current) return
    root.current?.closest('main')?.scrollTo?.(0, 0)
    heading.current?.focus()
  }, [step])

  function go(to: number) {
    moved.current = true
    setStep(to)
    setReached((r) => Math.max(r, to))
  }
  function customerOk() {
    const found = accountErrors(values)
    setErrors(found)
    return Object.keys(found).length === 0
  }
  const siteOk = () => siteLater || site.validate()

  /** Checks every step and saves. Answers whether it was saved. */
  async function save() {
    if (!customerOk()) {
      go(0)
      return false
    }
    if (!siteOk()) {
      go(1)
      return false
    }
    return send(async () => {
      made.current = await onCreate({
        account: accountFromForm(values),
        site: siteLater ? null : site.toSite(),
        note: values.notes,
      })
    })
  }

  async function next() {
    if (step === 0 && !customerOk()) return
    if (step === 1 && !siteOk()) return
    if (step < steps.length - 1) return go(step + 1)
    if (!(await save())) return
    const { account, site: added } = made.current!
    unsaved.allowLeaving()
    void navigate(accountPath(account.accountNumber, 'details', added?.siteNumber), {
      state: {
        notice: added
          ? `${account.name} was added, with a site.`
          : `${account.name} was added, without a site.`,
      },
    })
  }

  const duplicate = findDuplicate(accounts, values)
  const knownNames = [...new Set(accounts.map((a) => a.name))].sort()
  const repOptions = toOptions([...new Set([me, ...reps])].sort())
  const text = (field: 'name' | 'email' | 'cc' | 'bcc') => ({
    value: values[field],
    onChange: (event: { target: { value: string } }) => set({ [field]: event.target.value }),
    error: errors[field],
    // Autofill would offer the dealer's own details, not the customer's.
    autoComplete: 'off',
    slotProps: { htmlInput: { maxLength: personLimits[field] } },
  })

  return (
    <Box ref={root}>
      <FormPage
        title="Add Account"
        description="A new customer, their first site, and a last look before saving."
        onSubmit={() => void next()}
        actions={
          <FormActions
            primaryLabel={step < steps.length - 1 ? 'Next' : 'Create Account'}
            busy={sending === 'sending'}
            secondaryLabel={step > 0 ? 'Back' : undefined}
            onSecondary={() => go(step - 1)}
            cancelLabel="Cancel"
            onCancel={() => void navigate(backTo)}
            error={
              sending === 'failed'
                ? "Couldn't add the account. Check your connection and try again."
                : undefined
            }
          />
        }
      >
        <Stepper nonLinear alternativeLabel activeStep={step} aria-label="Steps">
          {steps.map((label, i) => (
            <Step key={label} completed={i < reached && i !== step}>
              <StepButton
                onClick={() => go(i)}
                disabled={i > reached}
                // Without it, the step's number runs into its name ("2Site").
                aria-label={label}
              >
                {label}
              </StepButton>
            </Step>
          ))}
        </Stepper>
        <Typography ref={heading} variant="h2" tabIndex={-1} sx={{ ...visuallyHiddenSx, outline: 'none' }}>
          {`Step ${step + 1} of ${steps.length}: ${steps[step]}`}
        </Typography>

        {step === 0 && (
          <>
            <FormSection title="Who They Are" headingLevel={3}>
              <FieldGrid columns={2}>
                <RadioCards
                  label="Role"
                  name="role"
                  required
                  options={roles}
                  value={values.role}
                  onChange={(role) => set({ role: role as NewAccount['role'] })}
                  span="full"
                />
                <TextField
                  {...text('name')}
                  label="Legal Name"
                  required
                  span="full"
                  helperText="As it will appear on the contract."
                />
              </FieldGrid>
              <BusinessFields values={values} onChange={set} />
            </FormSection>

            <FormSection
              title="How to Reach Them"
              headingLevel={3}
              description="We check these against your accounts, so the same customer isn't added twice."
            >
              <FieldGrid columns={2}>
                <TextField {...text('email')} label="Email" type="email" required span="full" />
                {moreEmails && (
                  <>
                    <TextField
                      {...text('cc')}
                      label="CC"
                      autoFocus
                      helperText="Put a comma between emails."
                    />
                    <TextField {...text('bcc')} label="BCC" helperText="Put a comma between emails." />
                  </>
                )}
              </FieldGrid>
              {!moreEmails && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={() => setMoreEmails(true)}
                  sx={{ alignSelf: 'flex-start' }}
                >
                  Add CC or BCC
                </Button>
              )}
              <PhoneFields
                phones={values.phones}
                primary={values.primaryPhone}
                onChange={(phones, primaryPhone) => set({ phones, primaryPhone })}
                errors={errors.phones}
              />
              <FieldGrid columns={2}>
                <SelectField
                  label="Preferred Contact"
                  options={contactMethods}
                  value={values.preferredContact || 'none'}
                  onChange={(value) =>
                    set({ preferredContact: value === 'none' ? '' : (value as ContactMethod) })
                  }
                />
                <SelectField
                  label="Best Time to Reach"
                  options={bestTimes}
                  value={values.bestTime || 'any'}
                  onChange={(value) => set({ bestTime: value === 'any' ? '' : (value as BestTime) })}
                />
              </FieldGrid>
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
                      Open account
                    </Button>
                  }
                >
                  {duplicate.name} (account {duplicate.accountNumber}) has this email or phone. They may
                  already be a customer.
                </Alert>
              )}
            </FormSection>

            <FormSection title="Lead Details" headingLevel={3}>
              <FieldGrid columns={2}>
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
                    options={knownNames}
                    value={values.referredBy}
                    onChange={(referredBy) => set({ referredBy })}
                    allowNew
                    maxLength={maxReferredBy}
                    helperText="Pick someone you know, or type a new name."
                  />
                </ConditionalField>
                <SelectField
                  label="Account Rep"
                  required
                  options={repOptions}
                  value={values.accountRep || me}
                  onChange={(accountRep) => set({ accountRep: accountRep === me ? '' : accountRep })}
                  helperText="Who looks after this customer."
                />
                <TextField
                  label="Notes"
                  multiline
                  minRows={3}
                  span="full"
                  value={values.notes}
                  onChange={(event) => set({ notes: event.target.value })}
                  helperText="Saved as the account's first note."
                  slotProps={{ htmlInput: { maxLength: personLimits.notes } }}
                />
              </FieldGrid>
            </FormSection>
          </>
        )}

        {step === 1 && (
          <>
            <FormSection title="First Site" headingLevel={3}>
              <RadioCards
                label="Add the first site"
                name="siteWhen"
                required
                options={whenOptions}
                value={siteLater ? 'later' : 'now'}
                onChange={(when) => setSiteLater(when === 'later')}
              />
            </FormSection>
            {!siteLater && <SiteFields form={site} />}
          </>
        )}

        {step === 2 && (
          <>
            <ReviewCard title="Customer" onEdit={() => go(0)} rows={customerRows(values, me)} />
            <ReviewCard
              title="Site"
              onEdit={() => go(1)}
              rows={siteLater ? [] : siteRows(site)}
              empty="Added later, from the account page."
            />
          </>
        )}
      </FormPage>
      {unsaved.dialog}
    </Box>
  )
}

type Row = [label: string, value: ReactNode]

function customerRows(v: AccountForm, me: string): Row[] {
  const phones = v.phones.filter((p) => p.number.trim())
  const rows: (Row | false)[] = [
    ['Role', v.role],
    ['Legal Name', v.name],
    v.isBusiness && ['Company', [v.company, v.title].filter(Boolean).join(', ')],
    ['Email', v.email],
    v.cc.trim() !== '' && ['CC', v.cc],
    v.bcc.trim() !== '' && ['BCC', v.bcc],
    phones.length > 0 && [
      phones.length > 1 ? 'Phones' : 'Phone',
      phones
        .map((p) => {
          const marks = [
            p.type,
            p.id === v.primaryPhone && phones.length > 1 && 'primary',
            smsOn(p) && 'texts OK',
          ]
          return `${formatPhone(p.number)} (${marks.filter(Boolean).join(', ')})`
        })
        .join('; '),
    ],
    ['Preferred Contact', v.preferredContact || 'No preference'],
    ['Best Time', v.bestTime || 'Any time'],
    ['Source', v.source],
    v.source === 'Referral' && v.referredBy.trim() !== '' && ['Referred By', v.referredBy],
    ['Account Rep', v.accountRep || me],
    v.notes.trim() !== '' && ['Notes', v.notes],
  ]
  return rows.filter((row): row is Row => row !== false && row[1] !== '')
}

function siteRows({ values: v, choice, usage }: SiteForm): Row[] {
  const street = [v.address, v.unit && `Unit ${v.unit}`].filter(Boolean).join(', ')
  const rows: (Row | false)[] = [
    ['Site Type', v.type],
    v.type === 'Commercial' && ['Company', v.companyName],
    v.siteName.trim() !== '' && ['Site Name', v.siteName],
    ['Address', `${street}, ${v.city}, ${v.state} ${v.zip}`],
    v.county.trim() !== '' && ['County', v.county],
    ['Utility', [choice.utility?.name, choice.ratePlan].filter(Boolean).join(', ')],
    v.energyBill.trim() !== '' && [
      `${v.usagePeriod} Bill`,
      formatDollars(Number(v.energyBill.replace(/[$,]/g, ''))),
    ],
    usage !== '' && [`${v.usagePeriod} Usage`, `${usage} kWh`],
  ]
  return rows.filter((row): row is Row => row !== false)
}

/** One step's answers, with a way back to change them. */
function ReviewCard({
  title,
  rows,
  onEdit,
  empty,
}: {
  title: string
  rows: Row[]
  onEdit: () => void
  empty?: string
}) {
  return (
    <FormSection
      title={title}
      headingLevel={3}
      action={
        <Link component="button" type="button" onClick={onEdit} aria-label={`Edit ${title.toLowerCase()}`}>
          Edit
        </Link>
      }
    >
      {rows.length === 0 ? (
        <Typography color="textSecondary">{empty}</Typography>
      ) : (
        <Box
          component="dl"
          sx={{
            m: 0,
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'max-content 1fr' },
            columnGap: 3,
            rowGap: { xs: 0.25, sm: 1 },
            '& dt': { color: 'text.secondary' },
            '& dd': { m: 0, mb: { xs: 1, sm: 0 }, overflowWrap: 'anywhere', whiteSpace: 'pre-line' },
          }}
        >
          {rows.map(([label, value]) => (
            <Box key={label} sx={{ display: 'contents' }}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </Box>
          ))}
        </Box>
      )}
    </FormSection>
  )
}
