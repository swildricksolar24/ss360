import MenuItem from '@mui/material/MenuItem'
import MuiTextField from '@mui/material/TextField'
import type { ReactNode } from 'react'
import { FieldError } from './FieldError'
import { FieldLabel } from './FieldLabel'
import { requiredMarkSx, spanSx, stackedLabelSx, type FieldSpan } from './fieldLayout'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectFieldProps {
  label: string
  options: readonly SelectOption[]
  value: string
  onChange: (value: string) => void
  required?: boolean
  helperText?: ReactNode
  error?: string
  disabled?: boolean
  name?: string
  id?: string
  span?: FieldSpan
}

/** Dropdown for one choice from a long list. For 2-4 options use <RadioCards>. */
export function SelectField({
  label,
  options,
  value,
  onChange,
  required = false,
  helperText,
  error,
  disabled,
  name,
  id,
  span,
}: SelectFieldProps) {
  return (
    <MuiTextField
      select
      id={id}
      name={name}
      label={<FieldLabel label={label} required={required} />}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      required={required}
      disabled={disabled}
      error={Boolean(error)}
      helperText={error ? <FieldError>{error}</FieldError> : helperText}
      fullWidth
      slotProps={{ inputLabel: { shrink: true }, input: { notched: false } }}
      sx={[spanSx(span), requiredMarkSx, stackedLabelSx]}
    >
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </MenuItem>
      ))}
    </MuiTextField>
  )
}
