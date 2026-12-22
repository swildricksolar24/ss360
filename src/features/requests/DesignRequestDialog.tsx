import { useState } from 'react'
import type { NewDesignRequest, ProposalSystem, Site } from '../../api/types'
import {
  AttachmentDropzone,
  CheckboxGroup,
  ConditionalField,
  FieldGrid,
  FormDialog,
  FormSection,
  RadioCards,
  TextField,
  useFormSending,
  type AttachedFile,
} from '../../components/form'
import { MainServiceFields } from '../sites/MainServiceFields'
import { requestFiles, requestFilesHint } from './attachments'

const systems: { value: ProposalSystem; label: string; description: string }[] = [
  { value: 'Solar + Battery', label: 'Solar + Battery', description: 'Panels and storage' },
  { value: 'Solar Only', label: 'Solar Only', description: 'Panels only' },
  { value: 'Battery Only', label: 'Battery Only', description: 'Storage only' },
]
const hasSolar = (system: ProposalSystem) => system !== 'Battery Only'
const hasBattery = (system: ProposalSystem) => system !== 'Solar Only'

const choices = (...names: string[]) => names.map((name) => ({ value: name, label: name }))
const panelBrands = choices('Panasonic', 'Hyundai', 'REC')
const inverterBrands = choices('Tesla', 'Enphase')
const batteryBrands = choices('Tesla', 'Enphase', 'FranklinWH (AC)', 'FranklinWH (DC)')
const locations = choices('Outside', 'Garage')

/** Starts the way the live form does: the first choice ticked in each group. */
const startValues = (site: Site) => ({
  system: 'Solar + Battery' as ProposalSystem,
  panels: ['Panasonic'],
  panelQty: '',
  desiredOffset: '100',
  inverters: ['Tesla'],
  batteries: ['Tesla'],
  batteryQty: '',
  expansionPackQty: '',
  batteryLocations: ['Outside'],
  mainService: site.mainService,
  notes: '',
  files: [] as AttachedFile[],
})
type Values = ReturnType<typeof startValues>
type Errors = Partial<Record<keyof Values, string>>

const toNumber = (text: string) => (text.trim() ? Number(text) : null)
const isWhole = (text: string) => /^\d*$/.test(text.trim())

/** What gets sent. Answers to hidden questions are left out. */
function toRequest(v: Values, siteNumber: string): NewDesignRequest {
  const solar = hasSolar(v.system)
  const battery = hasBattery(v.system)
  return {
    siteNumber,
    system: v.system,
    panels: solar ? v.panels : [],
    panelQty: solar ? toNumber(v.panelQty) : null,
    desiredOffset: solar ? toNumber(v.desiredOffset) : null,
    inverters: solar ? v.inverters : [],
    batteries: battery ? v.batteries : [],
    batteryQty: battery ? toNumber(v.batteryQty) : null,
    expansionPackQty: battery && v.batteries.includes('Tesla') ? toNumber(v.expansionPackQty) : null,
    batteryLocations: battery ? v.batteryLocations : [],
    mainService: v.mainService,
    notes: v.notes.trim(),
    attachments: v.files.map((f) => f.name),
  }
}

function check(v: Values): Errors {
  const errors: Errors = {}
  if (hasSolar(v.system)) {
    if (!isWhole(v.panelQty)) errors.panelQty = 'Enter a whole number, like 24'
    if (!isWhole(v.desiredOffset)) errors.desiredOffset = 'Enter a whole number, like 100'
  }
  if (hasBattery(v.system)) {
    if (!v.batteries.length) errors.batteries = 'Pick at least one battery'
    if (!isWhole(v.batteryQty)) errors.batteryQty = 'Enter a whole number, like 2'
    if (v.batteries.includes('Tesla') && !isWhole(v.expansionPackQty))
      errors.expansionPackQty = 'Enter a whole number, like 1'
  }
  return errors
}

export interface DesignRequestDialogProps {
  customer: string
  site: Site
  /** Sends the request. The window stays open with an error if this fails. */
  onSubmit: (request: NewDesignRequest) => Promise<void>
  onClose: () => void
}

/**
 * Asks the design team for a proposal design on one site. Same questions, choices and starting
 * answers as the live portal's Design Request window, on the form standard.
 */
export function DesignRequestDialog({ customer, site, onSubmit, onClose }: DesignRequestDialogProps) {
  const [values, setValues] = useState(() => startValues(site))
  const [errors, setErrors] = useState<Errors>({})
  const [dirty, setDirty] = useState(false)
  const { state, send } = useFormSending()

  /** Saves an answer. A field's error goes away as soon as it's edited. */
  const set =
    <K extends keyof Values>(key: K) =>
    (value: Values[K]) => {
      setValues((v) => ({ ...v, [key]: value }))
      setErrors((e) => ({ ...e, [key]: undefined }))
      setDirty(true)
    }

  const number = (key: 'panelQty' | 'desiredOffset' | 'batteryQty' | 'expansionPackQty', label: string) => (
    <TextField
      label={label}
      value={values[key]}
      onChange={(e) => set(key)(e.target.value)}
      error={errors[key]}
      slotProps={{ htmlInput: { inputMode: 'numeric' } }}
    />
  )

  function submit() {
    const found = check(values)
    setErrors(found)
    if (Object.keys(found).length) return
    void send(() => onSubmit(toRequest(values, site.siteNumber)))
  }

  return (
    <FormDialog
      title="Design Request"
      description={`${customer} · ${site.type} · ${site.address}`}
      submitLabel="Submit Request"
      onSubmit={submit}
      onClose={onClose}
      dirty={dirty}
      state={state}
    >
      <FormSection title="System" headingLevel={3}>
        <FieldGrid columns={2}>
          <RadioCards
            label="Proposal Type"
            name="system"
            required
            options={systems}
            value={values.system}
            onChange={(value) => set('system')(value as ProposalSystem)}
          />
          <ConditionalField value={values.system} showWhen={hasSolar} title="Solar details">
            <FieldGrid columns={2}>
              <CheckboxGroup
                label="Panel"
                options={panelBrands}
                value={values.panels}
                onChange={set('panels')}
                span="full"
              />
              {number('panelQty', 'Panel Qty')}
              {number('desiredOffset', 'Desired Offset %')}
              <CheckboxGroup
                label="Inverter"
                options={inverterBrands}
                value={values.inverters}
                onChange={set('inverters')}
                span="full"
              />
            </FieldGrid>
          </ConditionalField>
          <ConditionalField value={values.system} showWhen={hasBattery} title="Battery details">
            <FieldGrid columns={2}>
              <CheckboxGroup
                label="Battery"
                required
                options={batteryBrands}
                value={values.batteries}
                onChange={set('batteries')}
                error={errors.batteries}
                span="full"
              />
              {number('batteryQty', 'Battery Qty')}
              {values.batteries.includes('Tesla') && number('expansionPackQty', 'Expansion Pack Qty')}
              <CheckboxGroup
                label="Battery Location"
                options={locations}
                value={values.batteryLocations}
                onChange={set('batteryLocations')}
                span="full"
              />
            </FieldGrid>
          </ConditionalField>
        </FieldGrid>
      </FormSection>

      <FormSection
        title="Main Service"
        headingLevel={3}
        description="Electrical panel ratings, filled in from the site."
      >
        <FieldGrid>
          <MainServiceFields value={values.mainService} onChange={set('mainService')} allRequired />
        </FieldGrid>
      </FormSection>

      <FormSection title="Notes and attachments" headingLevel={3}>
        <FieldGrid columns={1}>
          <TextField
            label="Additional Notes"
            multiline
            minRows={3}
            value={values.notes}
            onChange={(e) => set('notes')(e.target.value)}
            helperText="Visible to the designer."
            slotProps={{ htmlInput: { maxLength: 5000 } }}
          />
          <AttachmentDropzone
            label="Attachments"
            files={values.files}
            onChange={set('files')}
            {...requestFiles}
            helperText={`Site photos, bills or plans. ${requestFilesHint}`}
          />
        </FieldGrid>
      </FormSection>
    </FormDialog>
  )
}
