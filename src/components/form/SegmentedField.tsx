import FormControl from '@mui/material/FormControl'
import FormLabel from '@mui/material/FormLabel'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import { size } from '../../theme'
import { FieldLabel } from './FieldLabel'
import { legendSx, spanSx, type FieldSpan } from './fieldLayout'

export interface SegmentedFieldProps<V extends string> {
  label: string
  options: readonly { value: V; label: string }[]
  value: V
  onChange: (value: V) => void
  required?: boolean
  span?: FieldSpan
}

/**
 * A short either/or choice (Monthly or Annual) as buttons joined in one row, the height of an
 * input, so it can sit in a row of fields. Use RadioCards when the options need room to explain.
 */
export function SegmentedField<V extends string>({
  label,
  options,
  value,
  onChange,
  required = false,
  span,
}: SegmentedFieldProps<V>) {
  return (
    <FormControl component="fieldset" sx={[spanSx(span), { minWidth: 0 }]}>
      <FormLabel component="legend" sx={legendSx}>
        <FieldLabel label={label} required={required} />
      </FormLabel>
      <ToggleButtonGroup
        exclusive
        fullWidth
        color="secondary"
        value={value}
        onChange={(_, next: V | null) => next && onChange(next)}
        sx={{ '& .MuiToggleButton-root': { height: size.input, px: 2 } }}
      >
        {options.map((option) => (
          <ToggleButton key={option.value} value={option.value}>
            {option.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </FormControl>
  )
}
