import Box from '@mui/material/Box'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Typography from '@mui/material/Typography'
import { useId, type ReactNode } from 'react'
import { radius } from '../../theme'
import { FieldError } from './FieldError'
import { FieldLabel } from './FieldLabel'
import { focusRing, legendSx, requiredMarkSx, spanSx, type FieldSpan } from './fieldLayout'

export interface RadioCardOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

export interface RadioCardsProps {
  label: string
  name: string
  options: readonly RadioCardOption[]
  /** The chosen value, or '' for none. */
  value: string
  onChange: (value: string) => void
  required?: boolean
  /** How to answer, shown under the label. */
  helperText?: ReactNode
  /** Error message, shown under the cards. */
  error?: string
  /** Default 'full': the cards sit side by side across the grid and stack on phones. */
  span?: FieldSpan
  /** A small button at the right end of the label's line, e.g. Auto. */
  action?: ReactNode
}

/**
 * One choice from 2-4 options, shown as cards. The ST library has no radio button, so these
 * are built from ST tokens: neutral cards, Brand Green for the selected one.
 */
export function RadioCards({
  label,
  name,
  options,
  value,
  onChange,
  required = false,
  helperText,
  error,
  span = 'full',
  action,
}: RadioCardsProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [helperText && hintId, error && errorId].filter(Boolean).join(' ') || undefined
  return (
    <FormControl
      component="fieldset"
      required={required}
      error={Boolean(error)}
      sx={[spanSx(span), requiredMarkSx, { minWidth: 0 }]}
    >
      <FormLabel
        component="legend"
        // With a button across from it, the label is laid out like any line (a fieldset's label
        // otherwise sits above its box), so the two share a line, and the rest starts under both.
        sx={[legendSx, Boolean(action) && { float: 'left', width: '100%', pr: 10 }]}
      >
        <FieldLabel label={label} required={required} />
      </FormLabel>
      {action && <Box sx={{ position: 'absolute', top: 0, right: 0 }}>{action}</Box>}
      {helperText && (
        <FormHelperText id={hintId} error={false} sx={{ mx: 0, mt: -0.5, mb: 1 }}>
          {helperText}
        </FormHelperText>
      )}
      <RadioGroup
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={describedBy}
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: `repeat(${Math.min(options.length, 3)}, minmax(0, 1fr))`,
          },
          gap: { xs: 1, sm: 2 },
        }}
      >
        {options.map((option, index) => {
          const selected = option.value === value
          const labelId = `${id}-option-${index}-label`
          const descriptionId = option.description ? `${id}-option-${index}-description` : undefined
          return (
            <Box
              component="label"
              key={option.value}
              sx={(theme) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                p: 1.5,
                borderRadius: `${radius.card}px`,
                border: 1,
                borderColor: selected ? 'st.accentLine' : 'st.line',
                bgcolor: selected ? 'st.selected' : 'background.paper',
                cursor: option.disabled ? 'default' : 'pointer',
                opacity: option.disabled ? 0.6 : 1,
                '&:hover': option.disabled
                  ? undefined
                  : { borderColor: 'st.accentLine', bgcolor: 'st.selected' },
                '&:has(input:focus-visible)': focusRing(theme),
                ...(error && !selected ? { borderColor: 'error.main' } : {}),
              })}
            >
              <Radio
                value={option.value}
                color="secondary"
                disabled={option.disabled}
                disableRipple
                slotProps={{ input: { 'aria-labelledby': labelId, 'aria-describedby': descriptionId } }}
                sx={{ p: 0 }}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography id={labelId} variant="subtitle1" component="span" sx={{ display: 'block' }}>
                  {option.label}
                </Typography>
                {option.description && (
                  <Typography
                    id={descriptionId}
                    variant="body2"
                    component="span"
                    color="textSecondary"
                    sx={{ display: 'block' }}
                  >
                    {option.description}
                  </Typography>
                )}
              </Box>
            </Box>
          )
        })}
      </RadioGroup>
      {error && (
        <FormHelperText id={errorId} sx={{ mx: 0 }}>
          <FieldError>{error}</FieldError>
        </FormHelperText>
      )}
    </FormControl>
  )
}
