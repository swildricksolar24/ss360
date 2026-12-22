import { useState } from 'react'
import { AttachmentDropzone, type AttachedFile } from './AttachmentDropzone'
import { CheckboxGroup } from './CheckboxGroup'
import { ConditionalField } from './ConditionalField'
import { FieldGrid } from './FieldGrid'
import { FormActions } from './FormActions'
import { FormPage } from './FormPage'
import { FormSection } from './FormSection'
import { RadioCards } from './RadioCards'
import { SelectField } from './SelectField'
import { TextField } from './TextField'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const states = ['AZ', 'CA', 'NM', 'NV', 'TX', 'UT'].map((s) => ({ value: s, label: s }))
const panelBrands = ['Sample Solar 400W', 'Sample Solar 410W', 'Demo Panel 420W'].map((b) => ({
  value: b,
  label: b,
}))
const batteryBrands = ['Sample Battery 13.5 kWh', 'Demo Battery 10 kWh'].map((b) => ({
  value: b,
  label: b,
}))

interface Errors {
  firstName?: string
  lastName?: string
  email?: string
  proposalType?: string
}

export interface FormStandardExampleProps {
  /** Called with the entered values when the form passes its checks. */
  onSubmit?: (values: Record<string, unknown>) => void
  /** Starting attachments, for stories. */
  initialFiles?: AttachedFile[]
}

/**
 * The form standard put together: a made-up "New design request" form with every pattern
 * (sections, grid, required/optional, help and error text, radio cards, a conditional group,
 * checkboxes, attachments and the sticky action bar). Sample data only.
 */
export function FormStandardExample({ onSubmit, initialFiles = [] }: FormStandardExampleProps) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [state, setState] = useState('AZ')
  const [proposalType, setProposalType] = useState('')
  const [panelBrand, setPanelBrand] = useState('')
  const [batteryBrand, setBatteryBrand] = useState('')
  const [batteryLocation, setBatteryLocation] = useState<string[]>([])
  const [files, setFiles] = useState<AttachedFile[]>(initialFiles)
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Errors>({})

  // After a failed submit, a field's error goes away as soon as it is edited.
  function clearError(key: keyof Errors) {
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleSubmit() {
    const next: Errors = {}
    if (!firstName.trim()) next.firstName = 'Enter a first name'
    if (!lastName.trim()) next.lastName = 'Enter a last name'
    if (!email.trim()) next.email = 'Enter an email'
    else if (!emailPattern.test(email.trim())) next.email = 'Enter a valid email, like name@company.com'
    if (!proposalType) next.proposalType = 'Choose a proposal type'
    setErrors(next)
    if (Object.keys(next).length) return
    onSubmit?.({
      firstName,
      lastName,
      email,
      phone,
      state,
      proposalType,
      panelBrand,
      batteryBrand,
      batteryLocation,
      files,
      notes,
    })
  }

  return (
    <FormPage
      overline="Design request"
      title="New design request"
      onSubmit={handleSubmit}
      actions={<FormActions primaryLabel="Submit request" secondaryLabel="Save draft" cancelLabel="Cancel" />}
    >
      <FormSection title="Customer" description="Who the system is for. Use the name on the utility bill.">
        <FieldGrid>
          <TextField
            label="First name"
            required
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => {
              setFirstName(e.target.value)
              clearError('firstName')
            }}
            error={errors.firstName}
          />
          <TextField
            label="Last name"
            required
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => {
              setLastName(e.target.value)
              clearError('lastName')
            }}
            error={errors.lastName}
          />
          <TextField
            label="Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              clearError('email')
            }}
            error={errors.email}
          />
          <TextField
            label="Phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            helperText="For the site survey only."
          />
          <TextField label="Street address" required autoComplete="street-address" span={2} />
          <TextField label="City" required autoComplete="address-level2" />
          <SelectField label="State" required options={states} value={state} onChange={setState} />
          <TextField label="ZIP code" required autoComplete="postal-code" />
        </FieldGrid>
      </FormSection>

      <FormSection title="System" description="What to design. The fields below change with the system type.">
        <FieldGrid>
          <RadioCards
            label="Proposal type"
            name="proposalType"
            required
            value={proposalType}
            onChange={(next) => {
              setProposalType(next)
              clearError('proposalType')
            }}
            error={errors.proposalType}
            options={[
              { value: 'solar-battery', label: 'Solar + Battery', description: 'Panels and storage' },
              { value: 'solar', label: 'Solar only', description: 'Panels only' },
              { value: 'battery', label: 'Battery only', description: 'Storage only' },
            ]}
          />
          <ConditionalField value={proposalType} showWhen={['solar-battery', 'solar']} title="Panel details">
            <FieldGrid>
              <SelectField
                label="Panel brand"
                required
                options={panelBrands}
                value={panelBrand}
                onChange={setPanelBrand}
              />
              <TextField label="Panel quantity" required type="number" />
              <TextField label="Desired offset %" type="number" helperText="Leave blank to use 100%." />
            </FieldGrid>
          </ConditionalField>
          <ConditionalField
            value={proposalType}
            showWhen={['solar-battery', 'battery']}
            title="Battery details"
          >
            <FieldGrid>
              <SelectField
                label="Battery brand"
                required
                options={batteryBrands}
                value={batteryBrand}
                onChange={setBatteryBrand}
              />
              <TextField label="Battery quantity" required type="number" />
              <CheckboxGroup
                label="Battery location"
                required
                value={batteryLocation}
                onChange={setBatteryLocation}
                options={[
                  { value: 'garage', label: 'Garage' },
                  { value: 'outside', label: 'Outside' },
                  { value: 'basement', label: 'Basement' },
                ]}
              />
            </FieldGrid>
          </ConditionalField>
        </FieldGrid>
      </FormSection>

      <FormSection
        title="Attachments"
        optional
        description="Site photos, utility bills and plans. Up to 10 files, 25 MB each."
      >
        <AttachmentDropzone
          label="Files"
          files={files}
          onChange={setFiles}
          accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
          maxFiles={10}
          maxSizeMb={25}
          helperText="JPG, PNG, PDF or Word."
        />
      </FormSection>

      <FormSection title="Notes" description="Anything the designer should know.">
        <FieldGrid>
          <TextField
            label="Notes for the designer"
            multiline
            minRows={3}
            span="full"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </FieldGrid>
      </FormSection>
    </FormPage>
  )
}
