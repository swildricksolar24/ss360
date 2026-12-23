import Add from '@mui/icons-material/Add'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { useState } from 'react'
import { ConditionalField, FieldGrid, FormSection, SelectField, TextField } from '../../components/form'
import { personLimits, type PersonErrors, type PersonForm } from './person'
import { PhoneFields } from './PhoneFields'

export interface PersonFieldsProps {
  values: PersonForm
  onChange: (change: Partial<PersonForm>) => void
}

const titles = ['Co-Owner', 'Manager', 'Owner'].map((name) => ({ value: name, label: name }))

/** The "who" cards of Add Account, Add Contact and Add Referral: name, emails and phones. */
export function PersonFields({
  title,
  values,
  errors,
  onChange,
}: PersonFieldsProps & { title: string; errors: PersonErrors }) {
  const [moreEmails, setMoreEmails] = useState(false)
  const text = (field: 'name' | 'email' | 'cc' | 'bcc') => ({
    value: values[field],
    onChange: (event: { target: { value: string } }) => onChange({ [field]: event.target.value }),
    error: errors[field],
    // Autofill would offer the dealer's own details, not this person's.
    autoComplete: 'off',
    slotProps: { htmlInput: { maxLength: personLimits[field] } },
  })
  return (
    <>
      <FormSection title={title} headingLevel={3}>
        <FieldGrid columns={2}>
          <TextField {...text('name')} label="Legal Name" required />
          <TextField {...text('email')} label="Email" type="email" required />
          {moreEmails && (
            <>
              <TextField {...text('cc')} label="CC" autoFocus helperText="Put a comma between emails." />
              <TextField {...text('bcc')} label="BCC" helperText="Put a comma between emails." />
            </>
          )}
        </FieldGrid>
        {!moreEmails && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<Add />}
            onClick={() => setMoreEmails(true)}
            sx={{ alignSelf: 'flex-start' }}
          >
            Add CC or BCC
          </Button>
        )}
      </FormSection>
      <FormSection title="Phone" headingLevel={3}>
        <PhoneFields
          phones={values.phones}
          primary={values.primaryPhone}
          onChange={(phones, primaryPhone) => onChange({ phones, primaryPhone })}
          errors={errors.phones}
        />
      </FormSection>
    </>
  )
}

/** "This is a business account", which asks for the company and the person's title there. */
export function BusinessFields({ values, onChange }: PersonFieldsProps) {
  return (
    <>
      <FormControlLabel
        label="This is a business account"
        control={
          <Checkbox
            checked={values.isBusiness}
            onChange={(event) => onChange({ isBusiness: event.target.checked })}
          />
        }
        sx={{ alignSelf: 'flex-start' }}
      />
      <ConditionalField value={values.isBusiness} showWhen={true}>
        <FieldGrid columns={2}>
          <TextField
            label="Company"
            value={values.company}
            onChange={(event) => onChange({ company: event.target.value })}
            autoComplete="off"
            slotProps={{ htmlInput: { maxLength: personLimits.company } }}
          />
          <SelectField
            label="Title"
            options={titles}
            value={values.title}
            onChange={(title) => onChange({ title })}
          />
        </FieldGrid>
      </ConditionalField>
    </>
  )
}
