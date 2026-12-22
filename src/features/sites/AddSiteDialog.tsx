import { useState } from 'react'
import type { FindUtilities } from '../../api/sites'
import type { NewSite, SiteType } from '../../api/types'
import {
  ConditionalField,
  FieldGrid,
  FormDialog,
  FormSection,
  RadioCards,
  SelectField,
  TextField,
  useFormSending,
} from '../../components/form'
import { parseNumber } from '../../lib/parseNumber'
import { usStates } from '../../lib/usStates'
import { siteLimits } from './siteLimits'
import { UsageFields, UtilityFields } from './UtilityFields'
import { usageOrEstimate, useUtilityChoice, type UtilityChoice } from './useUtilityChoice'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))
const stateOptions = toOptions(usStates)
const siteTypes = toOptions(['Residential', 'Commercial'])
const periods = toOptions(['Monthly', 'Annual'])

const empty = {
  type: 'Residential' as SiteType,
  companyName: '',
  siteName: '',
  address: '',
  unit: '',
  city: '',
  state: '',
  zip: '',
  county: '',
  /** Empty until picked by hand. The form uses the best match for the address until then. */
  utility: '',
  ratePlan: '',
  usagePeriod: 'Monthly' as NewSite['usagePeriod'],
  energyBill: '',
  /** null until typed. The form estimates it from the bill until then. */
  usageKwh: null as string | null,
}
type Values = typeof empty
type Field = keyof Values
type Errors = Partial<Record<Field, string>>

/** Problems to fix before sending. A missing utility is explained by its own field at all times. */
function check(v: Values, { utility, ratePlan }: UtilityChoice, usage: string): Errors {
  const errors: Errors = {}
  const need = (field: 'companyName' | 'address' | 'city', message: string) => {
    if (!v[field].trim()) errors[field] = message
  }
  if (v.type === 'Commercial') need('companyName', "Enter the site's company name")
  need('address', 'Enter the street address')
  need('city', 'Enter the city')
  if (!v.state) errors.state = 'Pick a state'
  if (!/^\d{5}$/.test(v.zip)) errors.zip = 'Enter a 5-digit ZIP code'
  if (utility && !ratePlan) errors.ratePlan = 'Pick a rate plan'
  if (Number.isNaN(parseNumber(v.energyBill))) errors.energyBill = 'Enter an amount, like 185'
  if (Number.isNaN(parseNumber(usage))) errors.usageKwh = 'Enter a number, like 1200'
  return errors
}

export interface AddSiteDialogProps {
  customer: string
  accountNumber: string
  findUtilities: FindUtilities
  /** Saves the site. The window stays open with an error if this fails. */
  onSubmit: (site: NewSite) => Promise<void>
  onClose: () => void
}

/**
 * Adds a site to an account. Same questions as the live portal's Add New Site window, on the form
 * standard. The utilities on offer depend on the address.
 */
export function AddSiteDialog({
  customer,
  accountNumber,
  findUtilities,
  onSubmit,
  onClose,
}: AddSiteDialogProps) {
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState<Errors>({})
  const { state: sending, send } = useFormSending()

  const choice = useUtilityChoice(findUtilities, values, values)
  const usage = usageOrEstimate(values.usageKwh, values.energyBill, choice.utility)

  const set = <K extends Field>(field: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }
  const text = (field: Exclude<keyof typeof siteLimits, 'utilityAccount' | 'meterNumber'>) => ({
    value: values[field],
    onChange: (event: { target: { value: string } }) => set(field, event.target.value),
    error: errors[field],
    slotProps: { htmlInput: { maxLength: siteLimits[field] } },
  })

  function submit() {
    const found = check(values, choice, usage)
    choice.retry()
    setErrors(found)
    if (Object.keys(found).length || !choice.utility) return
    const { utility, ratePlan } = choice
    void send(() =>
      onSubmit({
        type: values.type,
        siteName: values.siteName.trim(),
        companyName: values.type === 'Commercial' ? values.companyName.trim() : '',
        address: values.address.trim(),
        unit: values.unit.trim(),
        city: values.city.trim(),
        state: values.state,
        zip: values.zip,
        county: values.county.trim(),
        utility: utility.name,
        ratePlan,
        usagePeriod: values.usagePeriod,
        energyBill: parseNumber(values.energyBill),
        usageKwh: parseNumber(usage),
      }),
    )
  }

  return (
    <FormDialog
      title="Add New Site"
      description={`${customer} · Account ${accountNumber}`}
      submitLabel="Add Site"
      onSubmit={submit}
      onClose={onClose}
      dirty={values !== empty}
      state={sending}
    >
      <FormSection title="Site" headingLevel={3}>
        <FieldGrid columns={2}>
          <RadioCards
            label="Site Type"
            name="siteType"
            required
            options={siteTypes}
            value={values.type}
            onChange={(value) => set('type', value as SiteType)}
          />
          <ConditionalField value={values.type} showWhen="Commercial">
            <TextField {...text('companyName')} label="Site Company Name" required />
          </ConditionalField>
          <TextField {...text('siteName')} label="Site Name" span="full" />
        </FieldGrid>
      </FormSection>

      {/* Autofill is off: it would offer the dealer's own address, not the customer's. */}
      <FormSection title="Site Address" headingLevel={3}>
        <FieldGrid>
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
        </FieldGrid>
      </FormSection>

      <FormSection title="Utility Information" headingLevel={3}>
        <FieldGrid columns={2}>
          <UtilityFields
            choice={choice}
            onUtility={(value) => set('utility', value)}
            onRatePlan={(value) => set('ratePlan', value)}
            ratePlanError={errors.ratePlan}
          />
          <RadioCards
            label="Current Usage"
            name="usagePeriod"
            options={periods}
            value={values.usagePeriod}
            onChange={(value) => set('usagePeriod', value as NewSite['usagePeriod'])}
          />
          <UsageFields
            utility={choice.utility}
            energyBill={values.energyBill}
            usageKwh={values.usageKwh}
            onEnergyBill={(value) => set('energyBill', value)}
            onUsageKwh={(value) => set('usageKwh', value)}
            errors={errors}
          />
        </FieldGrid>
      </FormSection>
    </FormDialog>
  )
}
