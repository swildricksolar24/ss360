import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import Snackbar from '@mui/material/Snackbar'
import { useQuery } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import type { FindAreaChoices, FindUtilities } from '../../api/sites'
import type { AgreementSigner, ProjectDetails, SiteType } from '../../api/types'
import { useNotYetBuilt } from '../../components/data'
import {
  ConditionalField,
  FieldGrid,
  FormActions,
  goToFirstError,
  NoOptionalMarks,
  RadioCards,
  SelectField,
  TextField,
  useFormSending,
  useUnsavedChanges,
} from '../../components/form'
import { formatNumber } from '../../lib/format'
import { parseNumber } from '../../lib/parseNumber'
import { usStates } from '../../lib/usStates'
import { useDebounced } from '../../lib/useDebounced'
import { AccountSection } from '../accounts/AccountSection'
import { detailSectionAnchor, detailSections, type DetailSectionId } from '../accounts/detailSections'
import { AutoSelect } from './AutoSelect'
import { MainServiceFields } from './MainServiceFields'
import { fromEntries, hasBadEntry, toEntries } from './monthlyUsage'
import { MonthlyUsageTable } from './MonthlyUsageTable'
import type { Signee } from './signees'
import { siteLimits } from './siteLimits'
import { UsageFields, UtilityFields } from './UtilityFields'
import { usageOrEstimate, useUtilityChoice, type UtilityChoice } from './useUtilityChoice'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))
const stateOptions = toOptions(usStates)
const siteTypes = toOptions(['Residential', 'Commercial'] satisfies SiteType[])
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
})
type Values = ReturnType<typeof toValues>
type Field = keyof Values
type Errors = Partial<Record<Field, string>>

const titleOf = (id: DetailSectionId) => detailSections.find((s) => s.id === id)!.title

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
  /** Which site this is about, for accounts with several. */
  siteLabel?: string
  details: ProjectDetails
  signees: Signee[]
  findUtilities: FindUtilities
  findAreaChoices: FindAreaChoices
  /** Saves the details. The form stays open with an error if this fails. */
  onSave: (details: ProjectDetails) => Promise<void>
}

/**
 * The account page's Details cards, always open to edit: everything kept about one site, with the live
 * portal's questions. Save and Cancel show once something is changed; leaving with unsaved edits asks
 * first.
 */
export function ProjectDetailsForm({
  siteLabel,
  details,
  signees,
  findUtilities,
  findAreaChoices,
  onSave,
}: ProjectDetailsFormProps) {
  // What was last saved, so a refresh in the background doesn't undo typing.
  const [start, setStart] = useState(() => toValues(details))
  const [values, setValues] = useState(start)
  const [errors, setErrors] = useState<Errors>({})
  const { state: sending, send, reset } = useFormSending()
  const [saved, setSaved] = useState(false)
  const { show, notice } = useNotYetBuilt()
  const root = useRef<HTMLFormElement>(null)
  const commercial = values.type === 'Commercial'

  const dirty = JSON.stringify(values) !== JSON.stringify(start)
  const unsaved = useUnsavedChanges({ dirty, saving: sending === 'sending', save, form: root })

  // With Auto Select on, the utility is the best match for the address, whatever was picked before.
  const choice = useUtilityChoice(findUtilities, values, {
    utility: values.autoSelectUtility ? '' : values.utility,
    ratePlan: values.ratePlan,
  })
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
  // With Auto Select on, or what was picked isn't on offer here, it's the best match for the address.
  const ahj = !values.autoSelectAhj && ahjs.includes(values.ahj) ? values.ahj : (ahjs[0] ?? '')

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
    // A missing utility is explained by its own field.
    if (Object.keys(found).length || !choice.utility) return false
    const utility = choice.utility.name
    const { months, ...same } = values
    const detail = values.usagePeriod === 'Detail'
    return send(() =>
      onSave({
        ...same,
        companyName: commercial ? values.companyName.trim() : '',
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
      }),
    )
  }

  async function submit() {
    if (!(await save())) return
    // What was saved is the new starting point, so Save and Cancel go away.
    setStart(values)
    reset()
    setSaved(true)
  }

  function cancel() {
    setValues(start)
    setErrors({})
    reset()
  }

  const agreement = (field: 'installationAgreement' | 'utilityPacket') => (
    <AgreementSection
      id={detailSectionAnchor(field)}
      title={titleOf(field)}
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
        // Keeps what is tabbed to clear of the Save bar.
        '& input, & [role="combobox"]': { scrollMarginBottom: (theme) => theme.spacing(14) },
      }}
    >
      {/* No "(optional)": a red asterisk alone marks what's needed. */}
      <NoOptionalMarks>
        {/* Autofill is off: it would offer the dealer's own address, not the customer's. */}
        <AccountSection id={detailSectionAnchor('address')} title={titleOf('address')} aside={siteLabel}>
          <FieldGrid>
            <TextField {...text('siteName')} label="Site Name" span={2} />
            <SelectField
              label="Site Type"
              options={siteTypes}
              value={values.type}
              onChange={(value) => set('type', value as SiteType)}
              helperText={commercial ? 'Commercial sites need a company name.' : undefined}
            />
            {commercial && (
              <TextField {...text('companyName')} label="Site Company Name" required span="full" />
            )}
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
            <AutoSelect
              field="AHJ"
              span={2}
              on={values.autoSelectAhj}
              // Turned off, it keeps the office on screen until another is picked.
              onChange={(on) => setValues((v) => ({ ...v, autoSelectAhj: on, ahj }))}
            >
              <SelectField
                label="AHJ"
                options={toOptions(ahjs)}
                value={ahj}
                onChange={(value) => set('ahj', value)}
                disabled={!ahjs.length || values.autoSelectAhj}
                helperText={
                  nearby.isError
                    ? "Couldn't look up permit offices for this address."
                    : values.autoSelectAhj && ahj
                      ? 'The office that issues permits. Picked from the address.'
                      : 'The office that issues permits for this address.'
                }
              />
            </AutoSelect>
          </FieldGrid>
        </AccountSection>

        <AccountSection id={detailSectionAnchor('utility')} title={titleOf('utility')}>
          <FieldGrid columns={2}>
            <UtilityFields
              choice={choice}
              autoSelect={{
                on: values.autoSelectUtility,
                // Turned off, it keeps the utility on screen until another is picked.
                onChange: (on) =>
                  setValues((v) => ({ ...v, autoSelectUtility: on, utility: choice.utility?.name ?? '' })),
              }}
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
            <ConditionalField value={values.usagePeriod} showWhen="Detail" title="Utility Usage">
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

        <AccountSection id={detailSectionAnchor('service')} title={titleOf('service')}>
          {/* MSP Rating, Main Breaker and Busbar Rating on one line. */}
          <FieldGrid columns={3}>
            <MainServiceFields value={values.mainService} onChange={(value) => set('mainService', value)} />
          </FieldGrid>
        </AccountSection>

        {/* One under the other, so the account menu can tell which is being read. */}
        {agreement('installationAgreement')}
        {agreement('utilityPacket')}
        {(dirty || sending !== 'ready') && (
          <FormActions
            primaryLabel={sending === 'failed' ? 'Try again' : 'Save changes'}
            busy={sending === 'sending'}
            error={
              sending === 'failed'
                ? "Couldn't save the project details. Check your connection and try again."
                : undefined
            }
            cancelLabel="Cancel"
            onCancel={cancel}
          />
        )}
        {unsaved.dialog}
        {notice}
        <Snackbar
          open={saved}
          autoHideDuration={4000}
          onClose={() => setSaved(false)}
          message="Project details saved."
        />
      </NoOptionalMarks>
    </Box>
  )
}

/** Who signs one of the site's documents, and whether it goes out by itself. */
function AgreementSection(props: {
  id: string
  title: string
  value: AgreementSigner
  onChange: (value: AgreementSigner) => void
  signees: Signee[]
}) {
  const { value, onChange } = props
  const signee = props.signees.find((s) => s.email === value.signeeEmail)
  return (
    <AccountSection id={props.id} title={props.title}>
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
