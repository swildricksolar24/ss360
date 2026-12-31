import PersonOutlined from '@mui/icons-material/PersonOutlined'
import Box from '@mui/material/Box'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormHelperText from '@mui/material/FormHelperText'
import Switch from '@mui/material/Switch'
import { useId, useState } from 'react'
import type { DealerInfo, ProjectKind } from '../../api/types'
import {
  ConditionalField,
  FieldGrid,
  FormSection,
  ImageField,
  SelectField,
  TextField,
} from '../../components/form'
import { proposalParts } from './proposalParts'
import { isPhone } from '../../lib/phone'
import { emailProblem } from '../auth/authRules'
import { addressProblems, emptyAddress } from './address'
import { AddressFields } from './AddressFields'
import { Facts } from './Facts'
import { SettingsForm } from './SettingsForm'
import { KindSwitch } from './SwitchBetween'
import { useSettingsForm, type Problems } from './useSettingsForm'

const positions = ['Owner', 'Sales Manager', 'Office Manager', 'Energy Consultant'].map((name) => ({
  value: name,
  label: name,
}))

/** The live form's limits. */
const limits = {
  name: 50,
  phone: 14,
  nameInProposal: 50,
  bankName: 50,
  accountNumber: 50,
  routingNumber: 9,
}

function check(v: DealerInfo): Problems {
  return {
    name: v.name.trim() ? undefined : 'Enter your name',
    phone: !v.phone.trim() || isPhone(v.phone) ? undefined : 'Enter a 10-digit phone number',
    ownEmail: v.ownEmail === null ? undefined : emailProblem(v.ownEmail),
    ...addressProblems('address', v.address),
    ...(v.billingAddress && addressProblems('billing', v.billingAddress)),
    accountNumber: /^\d*$/.test(v.accountNumber.trim()) ? undefined : 'Use numbers only',
    routingNumber: /^(\d{9})?$/.test(v.routingNumber.trim()) ? undefined : 'Enter the 9-digit routing number',
  }
}

export interface DealerInfoFormProps {
  info: DealerInfo
  onSave: (info: DealerInfo) => Promise<void>
}

/** Settings → Dealer Information. Same questions as the live portal's tab. */
export function DealerInfoForm({ info, onSave }: DealerInfoFormProps) {
  const form = useSettingsForm({ saved: info, check, onSave })
  const { values, problems, change } = form
  const [kind, setKind] = useState<ProjectKind>('residential')
  const shown = values.showInProposal[kind]

  const set = <K extends keyof DealerInfo>(field: K, value: DealerInfo[K]) =>
    change((v) => ({ ...v, [field]: value }), field)
  const text = (field: keyof typeof limits) => ({
    value: values[field],
    onChange: (event: { target: { value: string } }) => set(field, event.target.value),
    error: problems[field],
    slotProps: { htmlInput: { maxLength: limits[field] } },
  })

  return (
    <SettingsForm title="Dealer Information" form={form}>
      <FormSection title="User Profile">
        <FieldGrid columns={2}>
          <ImageField
            label="Profile Image"
            uploadLabel="Upload Image"
            shape="round"
            value={values.photo}
            onChange={(photo) => set('photo', photo)}
            maxKb={500}
            helperText="JPG or PNG, up to 500 KB."
            empty={<PersonOutlined fontSize="large" aria-hidden />}
          />
          <TextField {...text('name')} label="Name" required autoComplete="name" />
          <TextField {...text('phone')} label="Phone" type="tel" autoComplete="tel-national" />
          <SelectField
            label="Position"
            options={positions}
            value={values.position}
            onChange={(position) => set('position', position)}
          />
        </FieldGrid>
        <Facts
          facts={[
            ['Email', values.email],
            ['DRM', values.drm],
          ]}
        />
      </FormSection>

      <FormSection title="Email Signature">
        <SwitchRow
          label="Use Your Own Email ID for Outgoing Emails"
          description="When off, emails go out from the portal's no-reply address."
          checked={values.ownEmail !== null}
          onChange={(on) => set('ownEmail', on ? values.email : null)}
        />
        <ConditionalField value={values.ownEmail !== null} showWhen={true}>
          <TextField
            label="Email ID"
            type="email"
            required
            value={values.ownEmail ?? ''}
            onChange={(event) => set('ownEmail', event.target.value)}
            error={problems.ownEmail}
            helperText="Connecting the mailbox itself isn't built yet."
            slotProps={{ htmlInput: { maxLength: 50 } }}
          />
        </ConditionalField>
        <TextField
          label="Signature"
          multiline
          minRows={4}
          value={values.signature}
          onChange={(event) => set('signature', event.target.value)}
          helperText="Added to the end of the emails you send."
        />
      </FormSection>

      <FormSection title="Company Info">
        <Facts
          facts={[
            ['Company Name', values.companyName],
            ['DBA', values.dba || 'None'],
            ['Displayed name', values.displayName === 'dba' ? 'DBA' : 'Company Name'],
            ['EIN', values.ein],
          ]}
        />
        <FieldGrid columns={2}>
          <TextField {...text('nameInProposal')} label="Name in Proposal" />
        </FieldGrid>
      </FormSection>

      <FormSection title="Company Address">
        <AddressFields
          prefix="address"
          value={values.address}
          onChange={(field, value) =>
            change((v) => ({ ...v, address: { ...v.address, [field]: value } }), `address.${field}`)
          }
          problems={problems}
        />
        <SwitchRow
          label="Different Billing Address"
          checked={values.billingAddress !== null}
          onChange={(on) => set('billingAddress', on ? emptyAddress : null)}
        />
        <ConditionalField value={values.billingAddress !== null} showWhen={true} title="Billing address">
          <AddressFields
            prefix="billing"
            value={values.billingAddress ?? emptyAddress}
            onChange={(field, value) =>
              change(
                (v) => ({ ...v, billingAddress: { ...(v.billingAddress ?? emptyAddress), [field]: value } }),
                `billing.${field}`,
              )
            }
            problems={problems}
          />
        </ConditionalField>
      </FormSection>

      <FormSection
        title="ACH Accounting Detail"
        description="Where your payments go. This is a prototype: don't enter real bank details."
      >
        <FieldGrid>
          <TextField {...text('bankName')} label="Bank Name" autoComplete="off" />
          <TextField
            {...text('accountNumber')}
            label="Account Number"
            autoComplete="off"
            slotProps={{ htmlInput: { maxLength: limits.accountNumber, inputMode: 'numeric' } }}
          />
          <TextField
            {...text('routingNumber')}
            label="Routing Number"
            autoComplete="off"
            slotProps={{ htmlInput: { maxLength: limits.routingNumber, inputMode: 'numeric' } }}
          />
        </FieldGrid>
      </FormSection>

      <FormSection
        title="Proposal Information"
        description="What a new proposal shows, unless you change it there."
      >
        <KindSwitch value={kind} onChange={setKind} />
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { md: 'repeat(2, minmax(0, 1fr))' } }}>
          {proposalParts.map((part) => (
            <SwitchRow
              key={part.id}
              label={part.label}
              description={part.description}
              checked={shown.includes(part.id)}
              onChange={(on) =>
                set('showInProposal', {
                  ...values.showInProposal,
                  // Keeps the list's order, whatever order they were switched on in.
                  [kind]: proposalParts
                    .map((p) => p.id)
                    .filter((id) => (id === part.id ? on : shown.includes(id))),
                })
              }
            />
          ))}
        </Box>
      </FormSection>
    </SettingsForm>
  )
}

function SwitchRow(props: {
  label: string
  description?: string
  checked: boolean
  onChange: (on: boolean) => void
}) {
  const hintId = useId()
  return (
    <Box>
      <FormControlLabel
        label={props.label}
        control={
          <Switch
            color="secondary"
            checked={props.checked}
            onChange={(event) => props.onChange(event.target.checked)}
            slotProps={{ input: { 'aria-describedby': props.description && hintId } }}
          />
        }
      />
      {props.description && (
        <FormHelperText id={hintId} sx={{ mx: 0, mt: 0, typography: 'body2' }}>
          {props.description}
        </FormHelperText>
      )}
    </Box>
  )
}
