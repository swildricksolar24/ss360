import MuiTextField, { type TextFieldProps as MuiTextFieldProps } from '@mui/material/TextField'
import type { ReactNode } from 'react'
import { FieldError } from './FieldError'
import { FieldLabel } from './FieldLabel'
import { requiredMarkSx, spanSx, type FieldSpan } from './fieldLayout'

export interface TextFieldProps extends Omit<
  MuiTextFieldProps,
  'label' | 'error' | 'helperText' | 'required' | 'variant' | 'select'
> {
  label: string
  /** Required shows a red *, optional shows "(optional)". */
  required?: boolean
  /** Hint under the field. Hidden while there is an error. */
  helperText?: ReactNode
  /** Error message. When set, the field turns red and this replaces the hint. */
  error?: string
  span?: FieldSpan
}

/** Text input for the form standard. Use `multiline` for notes. */
export function TextField({ label, required = false, helperText, error, span, sx, ...rest }: TextFieldProps) {
  return (
    <MuiTextField
      {...rest}
      label={<FieldLabel label={label} required={required} />}
      required={required}
      error={Boolean(error)}
      helperText={error ? <FieldError>{error}</FieldError> : helperText}
      fullWidth
      sx={[spanSx(span), requiredMarkSx, ...(Array.isArray(sx) ? sx : [sx])]}
    />
  )
}
