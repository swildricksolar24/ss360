import Autocomplete from '@mui/material/Autocomplete'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { TextField } from '../../components/form'
import { emailProblem } from '../auth/authRules'

export interface EmailsFieldProps {
  label: string
  value: string[]
  onChange: (emails: string[]) => void
  /** Offered while typing: the account's people. */
  known: string[]
  required?: boolean
  error?: string
  labelAction?: ReactNode
}

/** What's wrong with a list of emails, or undefined. */
export const emailsProblem = (emails: string[]) => {
  const bad = emails.find((email) => emailProblem(email))
  return bad && `${bad} isn't a valid email`
}

/** Several emails, each a chip to take off. Enter, a comma, a space or leaving the field adds what was typed. */
export function EmailsField({
  label,
  value,
  onChange,
  known,
  required,
  error,
  labelAction,
}: EmailsFieldProps) {
  const [typed, setTyped] = useState('')
  const add = (text: string) => {
    const more = text.split(/[\s,;]+/).filter(Boolean)
    if (more.length) onChange([...new Set([...value, ...more])])
  }
  return (
    <Autocomplete
      multiple
      freeSolo
      disableClearable
      size="small"
      options={known.filter((email) => !value.includes(email))}
      value={value}
      inputValue={typed}
      onInputChange={(_, text) => {
        if (!/[\s,;]/.test(text)) return setTyped(text)
        add(text)
        setTyped('')
      }}
      onChange={(_, next) => onChange([...new Set(next)])}
      onBlur={() => {
        add(typed)
        setTyped('')
      }}
      slotProps={{ chip: { size: 'small' } }}
      renderInput={({ slotProps, ...params }) => (
        <TextField
          {...params}
          slotProps={slotProps}
          label={label}
          required={required}
          error={error}
          labelAction={labelAction}
          type="email"
        />
      )}
    />
  )
}
