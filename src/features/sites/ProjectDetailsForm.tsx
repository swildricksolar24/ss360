import Box from '@mui/material/Box'
import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useQuery } from '@tanstack/react-query'
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { FindAreaChoices, FindUtilities } from '../../api/sites'
import type { AgreementSigner, ProjectDetails, SiteType } from '../../api/types'
import { useNotYetBuilt } from '../../components/data'
import {
  ConditionalField,
  FieldGrid,
  FormActions,
  goToFirstError,
  RadioCards,
  SelectField,
  TextField,
  useActionBarSlot,
  useFormSending,
  useUnsavedChanges,
} from '../../components/form'
import { parseNumber } from '../../lib/parseNumber'
import { usStates } from '../../lib/usStates'
import { useDebounced } from '../../lib/useDebounced'
import { AccountSection } from '../accounts/AccountSection'
import { detailSectionAnchor, detailSections, type DetailSectionId } from '../accounts/detailSections'
import { AutoCheck, autoCalculateTip } from './AutoSelect'
import { MainServiceFields } from './MainServiceFields'
import { fromEntries, hasBadEntry, toEntries } from './monthlyUsage'
import { MonthlyUsageTable } from './MonthlyUsageTable'
import { SigneeSection, type NewSignee } from './SigneeSection'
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

/**
 * Who signs: the installation agreement takes up to 2, the utility packet 1. Both start with the
 * primary contact when nobody has been picked, so neither is ever left without a signee.
 */
function signersOf(d: ProjectDetails, primary: string | undefined) {
  const start = primary ? [primary] : []
  const picked = (a: AgreementSigner, max: number) => ({
    ...a,
    signeeEmails: a.signeeEmails.length ? a.signeeEmails.slice(0, max) : start,
  })
  return {
    installationAgreement: picked(d.installationAgreement, 2),
    utilityPacket: picked(d.utilityPacket, 1),
  }
}

/** The saved details, as the fields hold them. */
const toValues = (d: ProjectDetails, primary?: string) => ({
  ...d,
  ...signersOf(d, primary),
  energyBill: asText(d.energyBill),
  /** null until typed. The form estimates it from the bill until then. */
  usageKwh: d.usageKwh === null ? null : String(d.usageKwh),
  months: toEntries(d.monthlyUsage),
  // Most systems are sized to cover the whole bill.
  desiredOffset: d.desiredOffset === null ? '100' : asText(d.desiredOffset),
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
  details: ProjectDetails
  signees: Signee[]
  findUtilities: FindUtilities
  findAreaChoices: FindAreaChoices
  /** Saves the details. The form stays open with an error if this fails. */
  onSave: (details: ProjectDetails) => Promise<void>
  /** Adds someone to the account's contacts, from a document's "Add a New Contact". */
  onAddContact?: (contact: NewSignee) => Promise<void>
}

/**
 * The account page's Details cards, always open to edit: everything kept about one site, with the live
 * portal's questions. Save and Cancel show once something is changed; leaving with unsaved edits asks
 * first.
 */
export function ProjectDetailsForm({
  details,
  signees,
  findUtilities,
  findAreaChoices,
  onSave,
  onAddContact,
}: ProjectDetailsFormProps) {
  // What was last saved, so a refresh in the background doesn't undo typing.
  const [start, setStart] = useState(() => toValues(details, signees[0]?.email))
  const [values, setValues] = useState(start)
  const [errors, setErrors] = useState<Errors>({})
  const { state: sending, send, reset } = useFormSending()
  const [saved, setSaved] = useState(false)
  const { show, notice } = useNotYetBuilt()
  const root = useRef<HTMLFormElement>(null)
  const formId = useId()
  // The page's slot at its bottom, so the Save bar stays in view past the form, down to the tables.
  const slot = useActionBarSlot()
  const inSlot = (bar: ReactNode) => (slot ? createPortal(bar, slot) : bar)
  const commercial = values.type === 'Commercial'

  const dirty = JSON.stringify(values) !== JSON.stringify(start)
  const unsaved = useUnsavedChanges({ dirty, saving: sending === 'sending', save, form: root })

  // With Auto Select on, the utility is the best match for the address, whatever was picked before.
  const choice = useUtilityChoice(findUtilities, values, {
    utility: values.autoSelectUtility ? '' : values.utility,
    ratePlan: values.ratePlan,
  })
  const usage = usageOrEstimate(values.usageKwh, values.energyBill, choice.utility)
  // Auto Calculate works from the utility's average price, so it waits for a utility.
  const price = choice.utility?.pricePerKwh
  // Only for an average month or a year: month by month, every number is typed in.
  const byMonth = values.usagePeriod === 'Detail'
  const calculating = values.autoCalculate && !byMonth && price !== undefined

  /** The bill, and with Auto Calculate on, the kWh it buys. */
  function setBill(text: string) {
    const bill = parseNumber(text)
    setValues((v) => ({
      ...v,
      energyBill: text,
      ...(calculating && !Number.isNaN(bill) && { usageKwh: bill ? String(Math.round(bill / price)) : '' }),
    }))
    setErrors((e) => ({ ...e, energyBill: undefined, usageKwh: undefined }))
  }
  /** The kWh, and with Auto Calculate on, what they cost. */
  function setKwh(text: string) {
    const kwh = parseNumber(text)
    setValues((v) => ({
      ...v,
      usageKwh: text,
      ...(calculating && !Number.isNaN(kwh) && { energyBill: kwh ? (kwh * price).toFixed(2) : '' }),
    }))
    setErrors((e) => ({ ...e, energyBill: undefined, usageKwh: undefined }))
  }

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
    <SigneeSection
      id={detailSectionAnchor(field)}
      title={titleOf(field)}
      kind={field === 'installationAgreement' ? 'agreement' : 'packet'}
      value={values[field]}
      onChange={(value: AgreementSigner) => set(field, value)}
      signees={signees}
      onAddContact={onAddContact}
    />
  )

  return (
    <Box
      component="form"
      id={formId}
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
      {/* Autofill is off: it would offer the dealer's own address, not the customer's. */}
      <AccountSection titleOutside id={detailSectionAnchor('address')} title={titleOf('address')}>
        <FieldGrid>
          <SelectField
            label="Site Type"
            options={siteTypes}
            value={values.type}
            onChange={(value) => set('type', value as SiteType)}
          />
          {/* A commercial site's company takes the name's place, and the name moves down a line. */}
          {commercial ? (
            <>
              <TextField {...text('companyName')} label="Site Company Name" required span={2} />
              <TextField {...text('siteName')} label="Site Name" span="full" />
            </>
          ) : (
            <TextField {...text('siteName')} label="Site Name" span={2} />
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
          <SelectField
            label="Authority Having Jurisdiction (AHJ)"
            span={2}
            options={toOptions(ahjs)}
            value={ahj}
            // Picking one by hand turns Auto off.
            onChange={(value) => setValues((v) => ({ ...v, ahj: value, autoSelectAhj: false }))}
            disabled={!ahjs.length}
            error={nearby.isError ? "Couldn't look up permit offices for this address." : undefined}
            labelAction={
              <AutoCheck
                text="Auto Select"
                field="AHJ"
                tip="Picks the permit office from the site's address. Choosing one yourself turns this off."
                on={values.autoSelectAhj}
                // Turned off, it keeps the office on screen until another is picked.
                onChange={(on) => setValues((v) => ({ ...v, autoSelectAhj: on, ahj }))}
              />
            }
          />
        </FieldGrid>
      </AccountSection>

      <AccountSection titleOutside id={detailSectionAnchor('utility')} title={titleOf('utility')}>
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
        </FieldGrid>
        <CardPart
          title="Current Usage"
          // On the heading line, for the part it fills in. Detail is typed month by month, so it hides.
          action={
            !byMonth && (
              <AutoCheck
                text="Auto Calculate"
                field="usage"
                tip={autoCalculateTip(choice.utility)}
                on={values.autoCalculate}
                onChange={(on) => set('autoCalculate', on)}
              />
            )
          }
        >
          {/* The bill, the usage, the offset and demand side by side: four short numbers. */}
          <FieldGrid columns={4}>
            <RadioCards
              label="Enter Usage As"
              name="usagePeriod"
              options={usagePeriods}
              value={values.usagePeriod}
              onChange={(value) => set('usagePeriod', value as Values['usagePeriod'])}
            />
            {!byMonth && (
              <UsageFields
                utility={choice.utility}
                energyBill={values.energyBill}
                usageKwh={values.usageKwh}
                onEnergyBill={setBill}
                onUsageKwh={setKwh}
                errors={errors}
                hints={false}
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
        </CardPart>
        <CardPart title="Utility Account">
          <FieldGrid columns={2}>
            <TextField {...text('utilityAccount')} label="Account #" autoComplete="off" />
            <TextField {...text('meterNumber')} label="Meter #" autoComplete="off" />
          </FieldGrid>
        </CardPart>
      </AccountSection>

      <AccountSection titleOutside id={detailSectionAnchor('service')} title={titleOf('service')}>
        {/* Main Service Panel (MSP) Rating, Main Breaker and Busbar Rating on one line. */}
        <FieldGrid columns={3}>
          <MainServiceFields value={values.mainService} onChange={(value) => set('mainService', value)} />
        </FieldGrid>
      </AccountSection>

      {/* One under the other, so the account menu can tell which is being read. */}
      {agreement('installationAgreement')}
      {agreement('utilityPacket')}
      {(dirty || sending !== 'ready') &&
        inSlot(
          <FormActions
            tone="changes"
            formId={formId}
            primaryLabel={sending === 'failed' ? 'Try Again' : 'Save Changes'}
            busy={sending === 'sending'}
            error={
              sending === 'failed'
                ? "Couldn't save the project details. Check your connection and try again."
                : undefined
            }
            cancelLabel="Cancel"
            onCancel={cancel}
          />,
        )}
      {unsaved.dialog}
      {notice}
      <Snackbar
        open={saved}
        autoHideDuration={4000}
        onClose={() => setSaved(false)}
        message="Project details saved."
      />
    </Box>
  )
}

/** A part of a card under a line, with its own heading. */
function CardPart({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Box
      component="section"
      aria-label={title}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        mt: 1.5,
        pt: 2.5,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Typography variant="h3">{title}</Typography>
        {action}
      </Box>
      {children}
    </Box>
  )
}
