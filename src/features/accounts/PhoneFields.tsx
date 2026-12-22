import Add from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Radio from '@mui/material/Radio'
import { useId } from 'react'
import type { PhoneType } from '../../api/types'
import { SelectField, TextField } from '../../components/form'
import { phoneTypes, smsOn, type PhoneRow } from './newAccount'

export interface PhoneFieldsProps {
  phones: PhoneRow[]
  /** The id of the phone to call first. */
  primary: number
  onChange: (phones: PhoneRow[], primary: number) => void
  /** By phone id. */
  errors?: Record<number, string>
}

/** One or more phone numbers, each of a different type. With several, one is marked as primary. */
export function PhoneFields({ phones, primary, onChange, errors }: PhoneFieldsProps) {
  const radioName = useId()
  const several = phones.length > 1
  const unused = phoneTypes.filter((type) => phones.every((p) => p.type !== type))
  const update = (id: number, change: Partial<PhoneRow>) =>
    onChange(
      phones.map((p) => (p.id === id ? { ...p, ...change } : p)),
      primary,
    )
  const remove = (id: number) => {
    const left = phones.filter((p) => p.id !== id)
    onChange(left, id === primary ? left[0].id : primary)
  }

  return (
    <>
      {phones.map((phone, i) => (
        <Box
          key={phone.id}
          role="group"
          aria-label={several ? `Phone ${i + 1}` : 'Phone'}
          sx={{
            display: 'grid',
            gap: { xs: 1, sm: 2 },
            gridTemplateColumns: { xs: '1fr', sm: '180px minmax(0, 1fr)' },
            alignItems: 'start',
            // A line between phones, since each takes two rows.
            '& + &': { borderTop: 1, borderColor: 'divider', pt: 2 },
          }}
        >
          <SelectField
            label="Phone Type"
            options={phoneTypes
              .filter((type) => type === phone.type || unused.includes(type))
              .map((type) => ({ value: type, label: type }))}
            value={phone.type}
            onChange={(type) => update(phone.id, { type: type as PhoneType })}
          />
          <TextField
            label="Phone"
            type="tel"
            autoComplete="off"
            value={phone.number}
            onChange={(event) => update(phone.id, { number: event.target.value })}
            error={errors?.[phone.id]}
            slotProps={{ htmlInput: { maxLength: 14 } }}
          />
          <Box
            sx={{
              gridColumn: '1 / -1',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: { sm: 2 },
            }}
          >
            <FormControlLabel
              label="SMS Opt-In"
              control={
                <Checkbox
                  checked={smsOn(phone)}
                  onChange={(event) => update(phone.id, { smsOptIn: event.target.checked })}
                />
              }
            />
            {several && (
              <>
                <FormControlLabel
                  label="Primary"
                  control={
                    <Radio
                      name={radioName}
                      checked={phone.id === primary}
                      onChange={() => onChange(phones, phone.id)}
                    />
                  }
                />
                <IconButton
                  aria-label={`Remove phone ${i + 1}`}
                  onClick={() => remove(phone.id)}
                  sx={{ ml: 'auto' }}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </>
            )}
          </Box>
        </Box>
      ))}
      {unused.length > 0 && (
        <Button
          size="small"
          variant="outlined"
          startIcon={<Add />}
          onClick={() =>
            onChange(
              [
                ...phones,
                {
                  id: Math.max(...phones.map((p) => p.id)) + 1,
                  type: unused[0],
                  number: '',
                  smsOptIn: null,
                },
              ],
              primary,
            )
          }
          sx={{ alignSelf: 'flex-start' }}
        >
          Add another phone
        </Button>
      )}
    </>
  )
}
