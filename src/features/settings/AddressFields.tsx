import type { PostalAddress } from '../../api/types'
import { FieldGrid, SelectField, TextField } from '../../components/form'
import { usStates } from '../../lib/usStates'
import type { Problems } from './useSettingsForm'

const stateOptions = usStates.map((name) => ({ value: name, label: name }))
/** The live form's limits, except ZIP code, which is 6 there. */
const limits = { address: 100, unit: 20, city: 30, zip: 5 }

export interface AddressFieldsProps {
  prefix: string
  value: PostalAddress
  onChange: (field: keyof PostalAddress, value: string) => void
  problems: Problems
}

export function AddressFields({ prefix, value, onChange, problems }: AddressFieldsProps) {
  const text = (field: keyof typeof limits) => ({
    value: value[field],
    onChange: (event: { target: { value: string } }) => onChange(field, event.target.value),
    error: problems[`${prefix}.${field}`],
    slotProps: { htmlInput: { maxLength: limits[field] } },
  })
  return (
    <FieldGrid>
      <TextField {...text('address')} label="Address" required span={2} />
      <TextField {...text('unit')} label="Unit #" />
      <TextField {...text('city')} label="City" required />
      <SelectField
        label="State"
        required
        options={stateOptions}
        value={value.state}
        onChange={(state) => onChange('state', state)}
        error={problems[`${prefix}.state`]}
      />
      <TextField {...text('zip')} label="Zip" required />
    </FieldGrid>
  )
}
