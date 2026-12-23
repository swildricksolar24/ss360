import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import type { FindAreaChoices, FindUtilities } from '../../api/sites'
import type { AgreementSigner, ProjectDetails, Site } from '../../api/types'
import { useNotYetBuilt } from '../../components/data'
import {
  ConditionalField,
  FieldGrid,
  FormActions,
  goToFirstError,
  RadioCards,
  RequiredNote,
  SearchSelectField,
  SelectField,
  TextField,
  useFormSending,
  useUnsavedChanges,
} from '../../components/form'
import { formatNumber } from '../../lib/format'
import { parseNumber } from '../../lib/parseNumber'
import { usStates } from '../../lib/usStates'
import { useDebounced } from '../../lib/useDebounced'
import { layout } from '../../theme'
import { AccountSection } from '../accounts/AccountSection'
import { installTypes } from './installTypes'
import { MainServiceFields } from './MainServiceFields'
import { fromEntries, hasBadEntry, toEntries } from './monthlyUsage'
import { MonthlyUsageTable } from './MonthlyUsageTable'
import type { Signee } from './signees'
import { siteLimits } from './siteLimits'
import { UsageFields, UtilityFields } from './UtilityFields'
import { usageOrEstimate, useUtilityChoice, type UtilityChoice } from './useUtilityChoice'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))
const stateOptions = toOptions(usStates)
const yesNo = toOptions(['Yes', 'No'])
const usagePeriods = [
  { value: 'Monthly', label: 'Monthly', description: 'An average month' },
  { value: 'Annual', label: 'Annual', description: 'The whole year' },
  { value: 'Detail', label: 'Detail', description: 'Each month on its own' },
]

/** The space between cards on the account page. */
const cardGap = { gap: { xs: 2, lg: 3 } }

const asText = (n: number | null) => (n === null ? '' : String(n))

/** The saved details, as the fields hold them. */
const toValues = (d: ProjectDetails) => ({
  ...d,
  energyBill: asText(d.energyBill),
  /** null until typed. The form estimates it from the bill until then. */
  usageKwh: d.usageKwh === null ? null : String(d.usageKwh),
  months: toEntries(d.monthlyUsage),
  desiredOffset: asText(d.desiredOffset),
  demandKw: asText(d.demandKw),
  hoa: d.hasHoa === null ? '' : d.hasHoa ? 'Yes' : 'No',
})
type Values = ReturnType<typeof toValues>
type Field = keyof Values
type Errors = Partial<Record<Field, string>>

/** Problems to fix before saving. A missing utility is explained by its own field at all times. */
function check(v: Values, { utility, ratePlan }: UtilityChoice, usage: string, commercial: boolean): Errors {
  const errors: Errors = {}
  if (commercial && !v.companyName.trim()) errors.companyName = "Enter the site's company name"
  if (!v.address.trim()) errors.address = 'Enter the street address'
  if (!v.city.trim()) errors.city = 'Enter the city'
  if (!v.state) errors.state = 'Pick a state'
  if (!/^\d{5}$/.test(v.zip)) errors.zip = 'Enter a 5-digit ZIP code'
  if (utility && !ratePlan) errors.ratePlan = 'Pick a rate plan'
  const number = (field: Field, text: string, message: string) => {
    if (Number.isNaN(parseNumber(text))) errors[field] = message
  }
  if (v.usagePeriod === 'Detail') {
    if (hasBadEntry(v.months)) errors.months = 'Enter numbers only'
  } else {
    number('energyBill', v.energyBill, 'Enter an amount, like 185')
    number('usageKwh', usage, 'Enter a number, like 1200')
  }
  number('desiredOffset', v.desiredOffset, 'Enter a number, like 100')
  number('demandKw', v.demandKw, 'Enter a number, like 8.5')
  return errors
}

export interface ProjectDetailsFormProps {
  site: Site
  /** Which site this is about, for accounts with several. */
  siteLabel?: string
  details: ProjectDetails
  signees: Signee[]
  /** Where Cancel and Save go: the same tab, to read. */
  backTo: string
  findUtilities: FindUtilities
  findAreaChoices: FindAreaChoices
  /** Saves the details. The form stays open with an error if this fails. */
  onSave: (details: ProjectDetails) => Promise<void>
}

/**
 * The Details tab's cards with fields in them: everything kept about one site, with the live portal's
 * questions. Leaving with unsaved edits asks first.
 */
export function ProjectDetailsForm({
  site,
  siteLabel,
  details,
  signees,
  backTo,
  findUtilities,
  findAreaChoices,
  onSave,
}: ProjectDetailsFormProps) {
  // What was saved when the form opened, so a refresh in the background doesn't undo typing.
  const [start] = useState(() => toValues(details))
  const [values, setValues] = useState(start)
  const [errors, setErrors] = useState<Errors>({})
  const { state: sending, send } = useFormSending()
  const { show, notice } = useNotYetBuilt()
  const navigate = useNavigate()
  const root = useRef<HTMLFormElement>(null)
  const commercial = site.type === 'Commercial'

  const dirty = JSON.stringify(values) !== JSON.stringify(start)
  const unsaved = useUnsavedChanges({ dirty, saving: sending === 'sending', save, form: root })

  // Opening the form shows its first card whole, clear of the Save bar.
  useEffect(() => {
    root.current?.firstElementChild?.scrollIntoView?.({ block: 'nearest' })
  }, [])

  const choice = useUtilityChoice(findUtilities, values, values)
  const usage = usageOrEstimate(values.usageKwh, values.energyBill, choice.utility)
  const yearly = values.usagePeriod === 'Monthly' ? parseNumber(usage) : null

  const area = { state: values.state, city: useDebounced(values.city.trim(), 300) }
  const nearby = useQuery({
    queryKey: ['area-choices', area.state, area.city],
    queryFn: () => findAreaChoices(area),
    enabled: area.state !== '' && area.city !== '',
  })
  // What was picked before shows until the choices for the address are in.
  const ahjs = nearby.data?.ahjs ?? [values.ahj].filter(Boolean)
  const ahjByHand = ahjs.includes(values.ahj)
  const ahj = ahjByHand ? values.ahj : (ahjs[0] ?? '')
  const communities = [...new Set([values.hoaCommunity, ...(nearby.data?.hoaCommunities ?? [])])].filter(
    Boolean,
  )

  const set = <K extends Field>(field: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }
  type TextName = keyof typeof siteLimits
  const text = (field: TextName) => ({
    value: values[field],
    onChange: (event: { target: { value: string } }) => set(field, event.target.value),
    error: errors[field],
    slotProps: { htmlInput: { maxLength: siteLimits[field] } },
  })
  const number = (field: 'desiredOffset' | 'demandKw', label: string) => (
    <TextField
      label={label}
      value={values[field]}
      onChange={(event) => set(field, event.target.value)}
      error={errors[field]}
      slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 12 } }}
    />
  )

  /** Checks and saves. Answers whether it was saved. */
  async function save() {
    const found = check(values, choice, usage, commercial)
    choice.retry()
    setErrors(found)
    if (Object.keys(found).length || !choice.utility) return false
    const utility = choice.utility.name
    const { hoa, months, ...same } = values
    const detail = values.usagePeriod === 'Detail'
    return send(() =>
      onSave({
        ...same,
        companyName: values.companyName.trim(),
        siteName: values.siteName.trim(),
        address: values.address.trim(),
        unit: values.unit.trim(),
        city: values.city.trim(),
        county: values.county.trim(),
        ahj,
        utility,
        ratePlan: choice.ratePlan,
        energyBill: detail ? null : parseNumber(values.energyBill),
        usageKwh: detail ? null : parseNumber(usage),
        monthlyUsage: detail ? fromEntries(months) : [],
        desiredOffset: parseNumber(values.desiredOffset),
        demandKw: parseNumber(values.demandKw),
        utilityAccount: values.utilityAccount.trim(),
        meterNumber: values.meterNumber.trim(),
        hasHoa: hoa === '' ? null : hoa === 'Yes',
        hoaCommunity: hoa === 'Yes' ? values.hoaCommunity : '',
      }),
    )
  }

  async function submit() {
    if (!(await save())) return
    unsaved.allowLeaving()
    void navigate(backTo, { replace: true, state: { notice: 'Project details saved.' } })
  }

  const agreement = (title: string, field: 'installationAgreement' | 'utilityPacket') => (
    <AgreementSection
      title={title}
      value={values[field]}
      onChange={(value) => set(field, value)}
      signees={signees}
    />
  )

  return (
    <Box
      component="form"
      ref={root}
      noValidate
      aria-label="Project Details"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        void submit()
        goToFirstError(event.currentTarget)
      }}
      sx={{
        ...cardGap,
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        // Keeps what is scrolled to, or tabbed to, clear of the Save bar.
        '& > section, & input, & [role="combobox"]': { scrollMarginBottom: (theme) => theme.spacing(14) },
        // Reaches the bottom of the page, where the action bar sits.
        mb: 'calc(-1 * var(--page-pad-bottom, 0px))',
      }}
    >
      {/* Autofill is off: it would offer the dealer's own address, not the customer's. */}
      <AccountSection title="Site address" aside={siteLabel} action={<RequiredNote />}>
        <FieldGrid>
          {/* The button that opened the form is gone, so the keyboard starts here. */}
          {commercial && (
            <TextField {...text('companyName')} label="Site Company Name" required span="full" autoFocus />
          )}
          <TextField {...text('siteName')} label="Site Name" span="full" autoFocus={!commercial} />
          <TextField {...text('address')} label="Address" required span={2} autoComplete="off" />
          <TextField {...text('unit')} label="Unit #" autoComplete="off" />
          <TextField {...text('city')} label="City" required autoComplete="off" />
          <SelectField
            label="State"
            required
            options={stateOptions}
            value={values.state}
            onChange={(value) => set('state', value)}
            error={errors.state}
          />
          <TextField
            {...text('zip')}
            label="Zip"
            required
            autoComplete="off"
            slotProps={{ htmlInput: { maxLength: siteLimits.zip, inputMode: 'numeric' } }}
          />
          <TextField {...text('county')} label="County" autoComplete="off" />
          <SelectField
            label="AHJ"
            options={toOptions(ahjs)}
            value={ahj}
            onChange={(value) => set('ahj', value)}
            disabled={!ahjs.length}
            span={2}
            helperText={
              nearby.isError
                ? "Couldn't look up permit offices for this address."
                : ahj && !ahjByHand
                  ? "The office that issues permits. Picked from the address. Change it if it's wrong."
                  : 'The office that issues permits for this address.'
            }
          />
        </FieldGrid>
      </AccountSection>

      <AccountSection title="Utility">
        <FieldGrid columns={2}>
          <UtilityFields
            choice={choice}
            onUtility={(value) => set('utility', value)}
            onRatePlan={(value) => set('ratePlan', value)}
            ratePlanError={errors.ratePlan}
          />
          <TextField {...text('utilityAccount')} label="Account #" autoComplete="off" />
          <TextField {...text('meterNumber')} label="Meter #" autoComplete="off" />
          <RadioCards
            label="Current Usage"
            name="usagePeriod"
            options={usagePeriods}
            value={values.usagePeriod}
            onChange={(value) => set('usagePeriod', value as Values['usagePeriod'])}
          />
          {values.usagePeriod !== 'Detail' && (
            <UsageFields
              utility={choice.utility}
              energyBill={values.energyBill}
              usageKwh={values.usageKwh}
              onEnergyBill={(value) => set('energyBill', value)}
              onUsageKwh={(value) => set('usageKwh', value)}
              errors={errors}
              usageHint={yearly ? `${formatNumber(yearly * 12)} kWh a year` : undefined}
            />
          )}
          <ConditionalField value={values.usagePeriod} showWhen="Detail" title="Utility usage">
            <MonthlyUsageTable
              value={values.months}
              onChange={(value) => set('months', value)}
              showErrors={Boolean(errors.months)}
              onFileAction={show}
            />
          </ConditionalField>
          {number('desiredOffset', 'Desired Offset (%)')}
          {number('demandKw', 'Demand kW')}
        </FieldGrid>
      </AccountSection>

      <AccountSection title="MSP + Install Type">
        <FieldGrid columns={2}>
          <MainServiceFields value={values.mainService} onChange={(value) => set('mainService', value)} />
          <SelectField
            label="Install Type"
            options={toOptions(installTypes)}
            value={values.installType}
            onChange={(value) => set('installType', value)}
          />
        </FieldGrid>
      </AccountSection>

      <AccountSection title="HOA Details">
        <FieldGrid columns={2}>
          <RadioCards
            label="Is there an HOA?"
            name="hoa"
            options={yesNo}
            value={values.hoa}
            onChange={(value) => set('hoa', value)}
          />
          <ConditionalField value={values.hoa} showWhen="Yes">
            <SearchSelectField
              label="Community Name"
              options={communities}
              value={values.hoaCommunity}
              onChange={(value) => set('hoaCommunity', value)}
              helperText="Type to search."
            />
          </ConditionalField>
        </FieldGrid>
      </AccountSection>

      <Box
        sx={{
          display: 'grid',
          ...cardGap,
          gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${layout.pairedCardMinWidth}px), 1fr))`,
        }}
      >
        {agreement('Installation Agreement', 'installationAgreement')}
        {agreement('Utility Packet Agreement', 'utilityPacket')}
      </Box>
      <FormActions
        primaryLabel={sending === 'failed' ? 'Try again' : 'Save changes'}
        primaryDisabled={!dirty}
        busy={sending === 'sending'}
        error={
          sending === 'failed'
            ? "Couldn't save the project details. Check your connection and try again."
            : undefined
        }
        cancelLabel="Cancel"
        onCancel={() => void navigate(backTo, { replace: true })}
      />
      {unsaved.dialog}
      {notice}
    </Box>
  )
}

/** Who signs one of the site's documents, and whether it goes out by itself. */
function AgreementSection(props: {
  title: string
  value: AgreementSigner
  onChange: (value: AgreementSigner) => void
  signees: Signee[]
}) {
  const { value, onChange } = props
  const signee = props.signees.find((s) => s.email === value.signeeEmail)
  return (
    <AccountSection title={props.title}>
      <SelectField
        label="Authorized Signee"
        options={props.signees.map((s) => ({ value: s.email, label: s.name }))}
        value={signee?.email ?? ''}
        onChange={(signeeEmail) => onChange({ ...value, signeeEmail })}
        helperText={
          signee
            ? [signee.email, signee.title].filter(Boolean).join(' · ')
            : "Pick one of the account's contacts."
        }
      />
      <FormControlLabel
        label="Auto Send Document"
        control={
          <Checkbox
            checked={value.autoSend}
            onChange={(event) => onChange({ ...value, autoSend: event.target.checked })}
          />
        }
        sx={{ alignSelf: 'flex-start' }}
      />
    </AccountSection>
  )
}
