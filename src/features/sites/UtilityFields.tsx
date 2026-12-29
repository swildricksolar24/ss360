import InputAdornment from '@mui/material/InputAdornment'
import type { ReactNode } from 'react'
import type { Utility } from '../../api/types'
import { SelectField, TextField } from '../../components/form'
import { AutoCheck } from './AutoSelect'
import { usageOrEstimate, type UtilityChoice } from './useUtilityChoice'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))

export interface UtilityFieldsProps {
  choice: UtilityChoice
  onUtility: (name: string) => void
  onRatePlan: (name: string) => void
  ratePlanError?: string
  /** Neither is required (Add Account, where only the address is). */
  optional?: boolean
  /**
   * Live's Auto Select on Utility, on the label's line. On, the utility follows the address; picking
   * one turns it off. With it, the field has no hint under it, only errors.
   */
  autoSelect?: { on: boolean; onChange: (on: boolean) => void }
}

/** Utility and rate plan, for a <FieldGrid>. */
export function UtilityFields({
  choice,
  onUtility,
  onRatePlan,
  ratePlanError,
  optional = false,
  autoSelect,
}: UtilityFieldsProps) {
  const { utilities, utility, ratePlan, hint, error } = choice
  const auto = autoSelect?.on ?? false
  return (
    <>
      <SelectField
        label="Utility Company"
        required={!optional}
        options={toOptions(utilities.map((u) => u.name))}
        value={utility?.name ?? ''}
        onChange={(name) => {
          autoSelect?.onChange(false)
          onUtility(name)
        }}
        disabled={!utilities.length}
        error={error}
        // With Auto Select, only why there's nothing to pick yet, e.g. no address.
        helperText={autoSelect && utilities.length ? undefined : hint}
        labelAction={
          autoSelect && (
            <AutoCheck
              text="Auto Select"
              field="Utility Company"
              tip="Picks the utility company from the site's address. Choosing one yourself turns this off."
              on={auto}
              onChange={autoSelect.onChange}
            />
          )
        }
      />
      <SelectField
        label="Rate Plan"
        required={!optional}
        options={toOptions(utility?.ratePlans ?? [])}
        value={ratePlan}
        onChange={onRatePlan}
        disabled={!utility}
        error={ratePlanError}
      />
    </>
  )
}

export interface UsageFieldsProps {
  utility: Utility | undefined
  energyBill: string
  /** null until typed. */
  usageKwh: string | null
  onEnergyBill: (value: string) => void
  onUsageKwh: (value: string) => void
  errors: { energyBill?: string; usageKwh?: string }
  /** Shown under usage when it isn't an estimate. */
  usageHint?: string
  /** Shown under the bill. */
  billHint?: string
  /** Set false for no lines under the fields, only errors. */
  hints?: boolean
  /** Auto Calculate, on the two fields' label line, beside what it fills in. */
  autoCalculate?: ReactNode
}

/** Energy bill and usage for one period, for a <FieldGrid>. */
export function UsageFields(props: UsageFieldsProps) {
  const { utility, energyBill, usageKwh, errors } = props
  const usage = usageOrEstimate(usageKwh, energyBill, utility)
  const estimated = usageKwh === null && usage !== ''
  return (
    <>
      <TextField
        label="Energy Bill"
        value={energyBill}
        onChange={(event) => props.onEnergyBill(event.target.value)}
        error={errors.energyBill}
        helperText={props.hints === false ? undefined : props.billHint}
        slotProps={{
          htmlInput: { maxLength: 12, inputMode: 'decimal' },
          input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
        }}
      />
      <TextField
        label="Usage (kWh)"
        labelAction={props.autoCalculate}
        value={usage}
        onChange={(event) => props.onUsageKwh(event.target.value)}
        error={errors.usageKwh}
        helperText={
          props.hints === false
            ? undefined
            : estimated
              ? 'Estimated from the bill. Change it if you know the number.'
              : props.usageHint
        }
        slotProps={{ htmlInput: { maxLength: 12, inputMode: 'decimal' } }}
      />
    </>
  )
}
