import Autocomplete from '@mui/material/Autocomplete'
import type { ReactNode } from 'react'
import { spanSx, type FieldSpan } from './fieldLayout'
import { TextField } from './TextField'

export interface SearchSelectFieldProps {
  label: string
  options: readonly string[]
  /** The picked option, or '' for none. */
  value: string
  onChange: (value: string) => void
  required?: boolean
  helperText?: ReactNode
  error?: string
  /** Also takes a typed answer that isn't on the list. */
  allowNew?: boolean
  maxLength?: number
  span?: FieldSpan
}

/** A dropdown to type in, for one choice from a list too long to scan. Otherwise use <SelectField>. */
export function SearchSelectField({
  label,
  options,
  value,
  onChange,
  allowNew = false,
  maxLength,
  span,
  ...field
}: SearchSelectFieldProps) {
  return (
    <Autocomplete
      options={options}
      value={value || null}
      onChange={(_, picked) => onChange(picked ?? '')}
      freeSolo={allowNew}
      onInputChange={allowNew ? (_, typed) => onChange(typed) : undefined}
      noOptionsText="No matches"
      renderInput={(params) => (
        <TextField
          {...params}
          {...field}
          label={label}
          slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, maxLength } }}
        />
      )}
      // The input has its own padding; Autocomplete's on top would make the box taller than other fields.
      sx={[spanSx(span), { '& .MuiAutocomplete-inputRoot': { py: 0 } }]}
    />
  )
}
