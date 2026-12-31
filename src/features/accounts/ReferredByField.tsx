import Add from '@mui/icons-material/Add'
import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import { useState } from 'react'
import { FieldGrid, FormDialog, TextField } from '../../components/form'
import { isPhone } from '../../lib/phone'
import { emailProblem } from '../auth/authRules'
import { personLimits } from './person'
import type { NewReferrer } from './referrer'

type Option = { name: string; adding?: boolean }
const filter = createFilterOptions<Option>()

export interface ReferredByFieldProps {
  /** People to search, by name. */
  names: readonly string[]
  /** The name picked, or ''. */
  value: string
  onChange: (name: string) => void
  /** Someone new, added with "Add …". */
  onAdd: (person: NewReferrer) => void
  maxLength: number
}

/**
 * Referred By: type to search the people already known. The list opens only once something is
 * typed. When nobody matches, "Add [name]" asks for their details, and they go under the account's
 * Referrals when it's saved.
 */
export function ReferredByField({ names, value, onChange, onAdd, maxLength }: ReferredByFieldProps) {
  const [typed, setTyped] = useState(value)
  const [adding, setAdding] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const options: Option[] = [...new Set(names)].sort().map((name) => ({ name }))

  return (
    <>
      <Autocomplete<Option>
        options={options}
        value={value ? { name: value } : null}
        inputValue={typed}
        onInputChange={(_, text, reason) => {
          setTyped(text)
          if (reason === 'clear') onChange('')
        }}
        // Search, not a list to scroll: nothing shows until a name is typed.
        open={open && typed.trim() !== '' && typed !== value}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        openOnFocus={false}
        forcePopupIcon={false}
        isOptionEqualToValue={(option, picked) => option.name === picked.name}
        getOptionLabel={(option) => option.name}
        filterOptions={(all, state) => {
          const found = filter(all, state)
          const text = state.inputValue.trim()
          const exact = all.some((o) => o.name.toLowerCase() === text.toLowerCase())
          return text && !exact ? [...found, { name: text, adding: true }] : found
        }}
        onChange={(_, picked) => {
          if (picked?.adding) {
            setAdding(picked.name)
            return
          }
          onChange(picked?.name ?? '')
          setTyped(picked?.name ?? '')
        }}
        onBlur={() => setTyped(value)}
        renderOption={({ key, ...props }, option) => (
          <Box component="li" key={key} {...props}>
            {option.adding ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'secondary.main' }}>
                <Add fontSize="small" />
                Add “{option.name}”
              </Box>
            ) : (
              option.name
            )}
          </Box>
        )}
        noOptionsText="No matches"
        renderInput={(params) => (
          <TextField
            {...params}
            label="Referred By"
            placeholder="Search by name"
            helperText="Search for who referred them. Not here? Add them."
            slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, maxLength } }}
          />
        )}
        sx={{ '& .MuiAutocomplete-inputRoot': { py: 0 } }}
      />
      {adding !== null && (
        // The window sits in a layer of its own, but its submit would still reach the account form.
        <Box component="span" onSubmit={(event) => event.stopPropagation()}>
          <AddReferrerDialog
            name={adding}
            maxName={maxLength}
            onAdd={(person) => {
              onAdd(person)
              onChange(person.name)
              setTyped(person.name)
              setAdding(null)
            }}
            onClose={() => {
              setTyped(value)
              setAdding(null)
            }}
          />
        </Box>
      )}
    </>
  )
}

function AddReferrerDialog({
  name,
  maxName,
  onAdd,
  onClose,
}: {
  name: string
  maxName: number
  onAdd: (person: NewReferrer) => void
  onClose: () => void
}) {
  const [values, setValues] = useState({ name, email: '', phone: '' })
  const [errors, setErrors] = useState<Partial<Record<keyof NewReferrer, string>>>({})
  const set = (key: keyof NewReferrer, text: string) => {
    setValues((v) => ({ ...v, [key]: text }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }
  function submit() {
    const person = { name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim() }
    const found = {
      name: person.name ? undefined : 'Enter their name',
      email: person.email ? emailProblem(person.email) : undefined,
      phone: person.phone && !isPhone(person.phone) ? 'Enter a 10-digit phone number' : undefined,
    }
    setErrors(found)
    if (found.name || found.email || found.phone) return
    onAdd(person)
  }
  return (
    <FormDialog
      title="Add Referrer"
      description="They're added under the account's Referrals when you save the account."
      submitLabel="Add Referrer"
      onSubmit={submit}
      onClose={onClose}
      dirty={Boolean(values.email || values.phone || values.name !== name)}
      state="ready"
      size="sm"
    >
      <FieldGrid columns={2}>
        <TextField
          label="Name"
          required
          span="full"
          value={values.name}
          onChange={(event) => set('name', event.target.value)}
          error={errors.name}
          slotProps={{ htmlInput: { maxLength: maxName } }}
        />
        <TextField
          label="Email"
          type="email"
          value={values.email}
          onChange={(event) => set('email', event.target.value)}
          error={errors.email}
          slotProps={{ htmlInput: { maxLength: personLimits.email } }}
        />
        <TextField
          label="Phone"
          type="tel"
          value={values.phone}
          onChange={(event) => set('phone', event.target.value)}
          error={errors.phone}
        />
      </FieldGrid>
    </FormDialog>
  )
}
