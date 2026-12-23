import Checkbox from '@mui/material/Checkbox'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormGroup from '@mui/material/FormGroup'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import { useId, type ReactNode } from 'react'
import { FieldError } from './FieldError'
import { FieldLabel } from './FieldLabel'
import { legendSx, requiredMarkSx, spanSx, type FieldSpan } from './fieldLayout'

export interface CheckboxOption {
  value: string
  label: string
  disabled?: boolean
}

export interface CheckboxGroupProps {
  label: string
  options: readonly CheckboxOption[]
  /** The checked values. */
  value: readonly string[]
  onChange: (value: string[]) => void
  required?: boolean
  /** Turn off outside a form, where nothing has to be filled in. */
  markOptional?: boolean
  /** How to answer, shown under the label. Default "Select all that apply." */
  helperText?: ReactNode
  error?: string
  span?: FieldSpan
}

/** Any number of choices from a short list, with ST's Brand Green checkboxes. */
export function CheckboxGroup({
  label,
  options,
  value,
  onChange,
  required = false,
  markOptional = true,
  helperText = 'Select all that apply.',
  error,
  span,
}: CheckboxGroupProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [helperText && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  function toggle(optionValue: string, checked: boolean) {
    // Keep the options' order, whatever order they were ticked in.
    const next = new Set(value)
    if (checked) next.add(optionValue)
    else next.delete(optionValue)
    onChange(options.map((o) => o.value).filter((v) => next.has(v)))
  }

  return (
    <FormControl
      component="fieldset"
      required={required}
      error={Boolean(error)}
      sx={[spanSx(span), requiredMarkSx, { minWidth: 0 }]}
    >
      <FormLabel component="legend" sx={legendSx}>
        {markOptional ? <FieldLabel label={label} required={required} /> : label}
      </FormLabel>
      {helperText && (
        <FormHelperText id={hintId} error={false} sx={{ mx: 0, mt: -0.5, mb: 0.5 }}>
          {helperText}
        </FormHelperText>
      )}
      <FormGroup row aria-describedby={describedBy} sx={{ columnGap: 1 }}>
        {options.map((option) => (
          <FormControlLabel
            key={option.value}
            label={option.label}
            disabled={option.disabled}
            control={
              <Checkbox
                color="secondary"
                name={option.value}
                checked={value.includes(option.value)}
                onChange={(event) => toggle(option.value, event.target.checked)}
              />
            }
          />
        ))}
      </FormGroup>
      {error && (
        <FormHelperText id={errorId} sx={{ mx: 0 }}>
          <FieldError>{error}</FieldError>
        </FormHelperText>
      )}
    </FormControl>
  )
}
