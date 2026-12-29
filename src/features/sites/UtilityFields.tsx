import InputAdornment from '@mui/material/InputAdornment'
import type { Utility } from '../../api/types'
import { SelectField, TextField } from '../../components/form'
import { AutoSelect } from './AutoSelect'
import { usageOrEstimate, type UtilityChoice } from './useUtilityChoice'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))

export interface UtilityFieldsProps {
  choice: UtilityChoice
  onUtility: (name: string) => void
  onRatePlan: (name: string) => void
  ratePlanError?: string
  /** Neither is required (Add Account, where only the address is). */
  optional?: boolean
  /** Live's Auto Select beside Utility. On, the utility follows the address and can't be picked. */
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
  const field = (
    <SelectField
      label="Utility"
      required={!optional}
      options={toOptions(utilities.map((u) => u.name))}
      value={utility?.name ?? ''}
      onChange={onUtility}
      disabled={!utilities.length || auto}
      error={error}
      helperText={auto && utility ? 'Picked from the address.' : hint}
    />
  )
  return (
    <>
      {autoSelect ? (
        <AutoSelect field="Utility" on={auto} onChange={autoSelect.onChange}>
          {field}
        </AutoSelect>
      ) : (
        field
      )}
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
        slotProps={{
          htmlInput: { maxLength: 12, inputMode: 'decimal' },
          input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
        }}
      />
      <TextField
        label="Usage (kWh)"
        value={usage}
        onChange={(event) => props.onUsageKwh(event.target.value)}
        error={errors.usageKwh}
        helperText={
          estimated ? 'Estimated from the bill. Change it if you know the number.' : props.usageHint
        }
        slotProps={{ htmlInput: { maxLength: 12, inputMode: 'decimal' } }}
      />
    </>
  )
}
