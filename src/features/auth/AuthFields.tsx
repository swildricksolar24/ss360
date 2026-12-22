import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { FieldError } from '../../components/form/FieldError'
import { stackedLabelSx } from '../../components/form/fieldLayout'

interface FieldProps {
  value: string
  onChange: (value: string) => void
  error?: string
}

export function EmailField({ value, onChange, error }: FieldProps) {
  return (
    <TextField
      label="Email"
      type="email"
      autoComplete="email"
      fullWidth
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={!!error}
      helperText={error && <FieldError>{error}</FieldError>}
      slotProps={{ inputLabel: { shrink: true }, input: { notched: false } }}
      sx={stackedLabelSx}
    />
  )
}

interface PasswordFieldProps extends FieldProps {
  label?: string
  /** "current-password" to sign in, "new-password" to set one: password managers act on it. */
  autoComplete?: 'current-password' | 'new-password'
  hint?: string
}

/** A password with its own show/hide button. */
export function PasswordField({
  label = 'Password',
  autoComplete = 'current-password',
  hint,
  value,
  onChange,
  error,
}: PasswordFieldProps) {
  const [shown, setShown] = useState(false)
  const name = label.toLowerCase()
  return (
    <TextField
      label={label}
      type={shown ? 'text' : 'password'}
      autoComplete={autoComplete}
      fullWidth
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={!!error}
      helperText={error ? <FieldError>{error}</FieldError> : hint}
      sx={stackedLabelSx}
      slotProps={{
        inputLabel: { shrink: true },
        input: {
          notched: false,
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={`${shown ? 'Hide' : 'Show'} ${name}`}
                onClick={() => setShown((s) => !s)}
                edge="end"
              >
                {shown ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  )
}
