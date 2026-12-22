import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink } from 'react-router'
import type { Registration } from '../../api/types'
import { FieldGrid } from '../../components/form/FieldGrid'
import { FormSection } from '../../components/form/FormSection'
import { SelectField } from '../../components/form/SelectField'
import { TextField } from '../../components/form/TextField'
import { usStates } from '../../lib/usStates'
import { AuthCard, BackToSignIn, PrototypeNote } from './AuthLayout'
import {
  emptyRegistration,
  heardFromOptions,
  maxLength,
  registrationProblems,
  type RegistrationErrors,
  type RegistrationField,
} from './registration'
import type { LoginPrefill } from './sampleAccounts'

const toOptions = (names: readonly string[]) => names.map((name) => ({ value: name, label: name }))
const stateOptions = toOptions(usStates)
const heardFrom = toOptions(heardFromOptions)
const fieldId = (field: RegistrationField) => `register-${field}`

/** What the live form's disclaimer covers, in short. Its legal text replaces this in the real portal. */
const disclaimer = [
  'Everything you entered is true and complete. False or missing information can void your application or end the relationship.',
  'The Company may contact you by phone, text, email or mail about this application.',
  'The Company may look into your application, including asking others for credit, employment and criminal information. You release everyone involved from liability for sharing it.',
  "If you join the Company's network, you'll follow its rules and policies, which can change without notice.",
]

export interface RegisterViewProps {
  /** Starting values, e.g. the email typed on the sign-in form. */
  initial?: Partial<Registration>
  sending?: boolean
  failed?: boolean
  onSubmit: (registration: Registration) => void
}

/** The live portal's "Register for Account" fields, in the same order, on the form template. */
export function RegisterView({ initial, sending, failed, onSubmit }: RegisterViewProps) {
  const [values, setValues] = useState<Registration>({ ...emptyRegistration, ...initial })
  const [errors, setErrors] = useState<RegistrationErrors>({})

  function change(field: RegistrationField, value: string) {
    const next = { ...values, [field]: value }
    setValues(next)
    // An error stays until its field is fixed; new ones only appear on Submit.
    if (errors[field] && !registrationProblems(next)[field]) setErrors({ ...errors, [field]: undefined })
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const problems = registrationProblems(values)
    setErrors(problems)
    const first = Object.keys(problems)[0] as RegistrationField | undefined
    if (first) document.getElementById(fieldId(first))?.focus()
    else
      onSubmit(
        Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()])) as unknown as Registration,
      )
  }

  const text = (field: RegistrationField) => ({
    id: fieldId(field),
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (event: { target: { value: string } }) => change(field, event.target.value),
    slotProps: { htmlInput: { maxLength: (maxLength as RegistrationLimits)[field] } },
  })
  const select = (field: RegistrationField) => ({
    id: fieldId(field),
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (value: string) => change(field, value),
  })

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, sm: 3 } }}
    >
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h1">Register for an account</Typography>
        <Typography variant="body1" sx={{ color: 'st.soft', mt: 0.5 }}>
          Tell us about your business to apply for a Solar Suite 360 account.
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          <Box component="span" sx={{ color: 'error.main' }}>
            *
          </Box>
          Indicates required field
        </Typography>
      </Box>

      <FormSection title="Business information">
        <FieldGrid columns={2}>
          <TextField {...text('companyName')} label="Company name" required autoComplete="organization" />
          <TextField {...text('dba')} label="DBA name" helperText="If you do business under another name" />
          <TextField {...text('address')} label="Address line 1" required autoComplete="address-line1" />
          <TextField {...text('unit')} label="Address line 2" autoComplete="address-line2" />
          <Box
            sx={{
              gridColumn: '1 / -1',
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
              columnGap: { sm: 3 },
              rowGap: 2,
              alignItems: 'start',
            }}
          >
            <TextField {...text('city')} label="City" required autoComplete="address-level2" />
            <SelectField {...select('state')} label="State" required options={stateOptions} />
            <TextField {...text('zip')} label="ZIP code" required autoComplete="postal-code" />
          </Box>
          <TextField {...text('ein')} label="EIN" required helperText="Your 9-digit federal tax ID" />
          <SelectField
            {...select('registrationState')}
            label="Registration state"
            required
            options={stateOptions}
            helperText="Where the business is registered"
          />
          <TextField {...text('website')} label="Business website" type="url" autoComplete="url" />
          <SelectField {...select('heardFrom')} label="How did you hear about us?" options={heardFrom} />
        </FieldGrid>
      </FormSection>

      <FormSection title="Contact information">
        <FieldGrid columns={2}>
          <TextField {...text('firstName')} label="First name" required autoComplete="given-name" />
          <TextField {...text('lastName')} label="Last name" required autoComplete="family-name" />
          <TextField {...text('email')} label="Email" required type="email" autoComplete="email" />
          <TextField {...text('phone')} label="Phone" required type="tel" autoComplete="tel-national" />
          <TextField
            {...text('comments')}
            label="Comments"
            multiline
            minRows={3}
            span="full"
            helperText={`${values.comments.length} / ${maxLength.comments} characters`}
          />
        </FieldGrid>
      </FormSection>

      <FormSection title="Disclaimer" description="By submitting this form, you agree that:">
        <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'grid', gap: 1, typography: 'body2' }}>
          {disclaimer.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </Box>
        <Typography variant="body2">
          You also agree to the{' '}
          <LegalLink href="https://portal.solartopps.com/doc/terms-and-conditions/">
            Terms and Conditions
          </LegalLink>{' '}
          and <LegalLink href="https://portal.solartopps.com/doc/privacy-policy/">Privacy Policy</LegalLink>.
        </Typography>
        <PrototypeNote>
          Prototype only: the portal's full disclaimer and its "I'm not a robot" check go here.
        </PrototypeNote>
        {failed && (
          <Alert severity="error">Couldn't send your application. Check your connection and try again.</Alert>
        )}
        <Button type="submit" variant="contained" size="large" fullWidth disabled={sending}>
          {sending ? 'Submitting…' : 'Submit application'}
        </Button>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
          Already have an account? <BackToSignIn email={values.email.trim()} />
        </Typography>
      </FormSection>
    </Box>
  )
}

type RegistrationLimits = Partial<Record<RegistrationField, number>>

function LegalLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} target="_blank" rel="noopener" sx={{ fontWeight: 600 }}>
      {children}
    </Link>
  )
}

/** After Submit. What the portal really does next is unknown, so this promises no date. */
export function RegisteredView({ companyName, email }: Pick<Registration, 'companyName' | 'email'>) {
  return (
    <>
      <AuthCard
        focusTitle
        title="Application sent"
        text={
          <>
            Thanks. We'll review the application for <strong>{companyName}</strong> and contact you at{' '}
            <strong>{email}</strong>.
          </>
        }
      >
        <Button
          component={RouterLink}
          to="/login"
          state={{ prefill: { email } } satisfies LoginPrefill}
          variant="contained"
          size="large"
          fullWidth
        >
          Back to sign in
        </Button>
      </AuthCard>
      <PrototypeNote>Prototype only: nothing was sent or saved.</PrototypeNote>
    </>
  )
}
