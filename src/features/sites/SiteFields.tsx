import type { NewSite, SiteType } from '../../api/types'
import {
  ConditionalField,
  FieldGrid,
  FormSection,
  RadioCards,
  SelectField,
  TextField,
} from '../../components/form'
import { usStates } from '../../lib/usStates'
import type { SiteForm } from './siteForm'
import { siteLimits } from './siteLimits'
import { AutoCheck, autoCalculateTip } from './AutoSelect'
import { UsageFields, UtilityFields } from './UtilityFields'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))
const stateOptions = toOptions(usStates)
const siteTypes = toOptions(['Residential', 'Commercial'])
const periods = toOptions(['Monthly', 'Annual'])

/** The Add Site questions in three cards: the site, its address, and its utility and usage. */
export function SiteFields({ form }: { form: SiteForm }) {
  const { values, errors, set, choice } = form
  const number = (field: 'desiredOffset' | 'demandKw', label: string) => (
    <TextField
      label={label}
      value={values[field]}
      onChange={(event) => set(field, event.target.value)}
      error={errors[field]}
      slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 12 } }}
    />
  )
  const text = (field: Exclude<keyof typeof siteLimits, 'utilityAccount' | 'meterNumber'>) => ({
    value: values[field],
    onChange: (event: { target: { value: string } }) => set(field, event.target.value),
    error: errors[field],
    slotProps: { htmlInput: { maxLength: siteLimits[field] } },
  })
  return (
    <>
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
            autoSelect={{ on: values.autoSelectUtility, onChange: form.setAutoSelect }}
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
            usageKwh={values.autoCalculate ? values.usageKwh : (values.usageKwh ?? '')}
            onEnergyBill={form.setBill}
            onUsageKwh={form.setKwh}
            errors={errors}
            hints={false}
            autoCalculate={
              <AutoCheck
                text="Auto Calculate"
                field="usage"
                tip={autoCalculateTip(choice.utility)}
                on={values.autoCalculate}
                onChange={(on) => set('autoCalculate', on)}
              />
            }
          />
          {number('desiredOffset', 'Desired Offset (%)')}
          {number('demandKw', 'Demand kW')}
        </FieldGrid>
      </FormSection>
    </>
  )
}
