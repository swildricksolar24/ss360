import Box from '@mui/material/Box'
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
  /** Something small at the right end of the label's line, e.g. an Auto Select checkbox. */
  labelAction?: ReactNode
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
  labelAction,
}: SelectFieldProps) {
  const field = (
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
      sx={[
        labelAction ? { '& .MuiInputLabel-root': { pr: 19 } } : spanSx(span),
        requiredMarkSx,
        stackedLabelSx,
      ]}
    >
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </MenuItem>
      ))}
    </MuiTextField>
  )
  if (!labelAction) return field
  return (
    <Box sx={[spanSx(span), { position: 'relative', minWidth: 0 }]}>
      {field}
      <Box sx={{ position: 'absolute', top: (theme) => theme.spacing(-0.375), right: 0, zIndex: 2 }}>
        {labelAction}
      </Box>
    </Box>
  )
}
