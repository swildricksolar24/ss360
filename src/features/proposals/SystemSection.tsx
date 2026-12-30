import AddIcon from '@mui/icons-material/Add'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { ProposalCatalog, SystemChoices } from '../../api/types'
import { FieldGrid, SelectField, TextField } from '../../components/form'
import { formatCurrency, formatNumber } from '../../lib/format'
import { radius } from '../../theme'
import { installTypes } from '../sites/installTypes'
import {
  assembliesFor,
  changeMaker,
  withArrayCopy,
  withNewArray,
  type ArrayRow,
  type ProposalErrors,
  type ProposalForm,
  type RowErrors,
} from './newProposal'
import { arrayTotals } from './proposalTotals'
import { ProposalSection } from './ProposalSection'
import { formatLoss } from './systemLoss'
import { SystemLossDialog } from './SystemLossDialog'

const toOptions = (names: readonly string[] = []) => names.map((name) => ({ value: name, label: name }))

export interface SystemSectionProps {
  form: ProposalForm
  onChange: (form: ProposalForm) => void
  errors: ProposalErrors
  choices: SystemChoices
  catalog: ProposalCatalog
  /** The inverter in use, picked by hand or by size. */
  inverter: string
  /** For the first array. */
  startAssembly: string
  startInstallType: string
  /** e.g. "About 20 panels (8.2 kW) would cover…", when there is enough to go on. */
  recommendation?: string
  hideCosts: boolean
  /** 3 in a window. */
  headingLevel?: 2 | 3
}

/** Panels, inverter, and the arrays: one group of fields for each roof face or ground mount. */
export function SystemSection({
  form,
  onChange,
  errors,
  choices,
  catalog,
  inverter,
  startAssembly,
  startInstallType,
  recommendation,
  hideCosts,
  headingLevel,
}: SystemSectionProps) {
  const { arrays } = form
  /** The array whose losses are open. */
  const [losing, setLosing] = useState<number | null>(null)
  const losingAt = arrays.findIndex((r) => r.id === losing)
  const assemblies = assembliesFor(choices, form)
  const set = (update: Partial<ProposalForm>) => onChange({ ...form, ...update })

  const addArray = () =>
    onChange(withNewArray(form, choices, { assembly: startAssembly, installType: startInstallType }))

  return (
    <ProposalSection part="system" title="System" description={recommendation} headingLevel={headingLevel}>
      <FieldGrid columns={2}>
        <SelectField
          label="Panel Manufacturer"
          required
          options={toOptions(Object.keys(choices.panels))}
          value={form.panelMaker}
          onChange={(panelMaker) => onChange(changeMaker(form, { panelMaker }, choices))}
          error={errors.panelMaker}
        />
        <SelectField
          label="Panel Model"
          required
          options={toOptions(choices.panels[form.panelMaker])}
          value={form.panelModel}
          onChange={(panelModel) => set({ panelModel })}
          disabled={!form.panelMaker}
        />
        <SelectField
          label="Inverter Manufacturer"
          required
          options={toOptions(Object.keys(choices.inverters))}
          value={form.inverterMaker}
          onChange={(inverterMaker) => onChange(changeMaker(form, { inverterMaker }, choices))}
          error={errors.inverterMaker}
        />
        <Box>
          <SelectField
            label="Inverter Model"
            options={toOptions(choices.inverters[form.inverterMaker])}
            value={inverter}
            onChange={(inverterModel) => set({ inverterModel })}
            disabled={form.autoInverter || !form.inverterMaker}
          />
          <FormControlLabel
            label="Pick the inverter automatically"
            control={
              <Checkbox
                color="secondary"
                checked={form.autoInverter}
                // Turning it off keeps the one it had picked.
                onChange={(event) => set({ autoInverter: event.target.checked, inverterModel: inverter })}
              />
            }
          />
        </Box>
      </FieldGrid>

      {arrays.map((row, i) => (
        <ArrayFields
          key={row.id}
          name={`Array ${i + 1}`}
          row={row}
          errors={errors.arrays?.[row.id] ?? {}}
          assemblies={assemblies}
          totals={arrayTotals(row, form.panelModel, catalog)}
          hideCosts={hideCosts}
          onChange={(update) =>
            set({ arrays: arrays.map((r) => (r.id === row.id ? { ...r, ...update } : r)) })
          }
          onLoss={() => setLosing(row.id)}
          onCopy={() => onChange(withArrayCopy(form, i))}
          onRemove={() => set({ arrays: arrays.filter((r) => r.id !== row.id) })}
        />
      ))}
      {!arrays.length && (
        <Typography color="textSecondary">
          No panels yet. Add an array for each group of panels that faces the same way.
        </Typography>
      )}
      <Button variant="outlined" startIcon={<AddIcon />} onClick={addArray} sx={{ alignSelf: 'flex-start' }}>
        Add Array
      </Button>
      {losingAt >= 0 && (
        // Its Save is not the page's: React would pass it on to the form this section is in.
        <Box onSubmit={(event) => event.stopPropagation()}>
          <SystemLossDialog
            array={`Array ${losingAt + 1}`}
            losses={arrays[losingAt].losses}
            onSave={(losses) => {
              set({ arrays: arrays.map((r) => (r.id === losing ? { ...r, losses } : r)) })
              setLosing(null)
            }}
            onClose={() => setLosing(null)}
          />
        </Box>
      )}
    </ProposalSection>
  )
}

function ArrayFields(props: {
  name: string
  row: ArrayRow
  errors: RowErrors
  assemblies: string[]
  totals: ReturnType<typeof arrayTotals>
  hideCosts: boolean
  onChange: (update: Partial<ArrayRow>) => void
  onLoss: () => void
  onCopy: () => void
  onRemove: () => void
}) {
  const { name, row, errors, totals, onChange } = props
  const number = (field: 'azimuth' | 'pitch' | 'qty', label: string, digits: number) => (
    <TextField
      label={label}
      required
      value={row[field]}
      onChange={(event) => onChange({ [field]: event.target.value.replace(/\D/g, '').slice(0, digits) })}
      error={errors[field]}
      slotProps={{ htmlInput: { inputMode: 'numeric' } }}
    />
  )
  return (
    <Box
      role="group"
      aria-label={name}
      sx={{ border: 1, borderColor: 'divider', borderRadius: `${radius.card}px`, p: 2 }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
        <Typography variant="h3" sx={{ flex: 1, whiteSpace: 'nowrap' }}>
          {name}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            onClick={props.onLoss}
            aria-label={`System Loss for ${name}`}
          >
            System Loss
          </Button>
          <Button size="small" variant="outlined" onClick={props.onCopy} aria-label={`Copy ${name}`}>
            Copy
          </Button>
          <Button size="small" variant="outlined" onClick={props.onRemove} aria-label={`Remove ${name}`}>
            Remove
          </Button>
        </Box>
      </Box>
      <FieldGrid>
        <SelectField
          label="Description (Assembly)"
          required
          span={2}
          options={toOptions(props.assemblies)}
          value={row.assembly}
          onChange={(assembly) => onChange({ assembly })}
          error={errors.assembly}
        />
        <SelectField
          label="Install Type"
          required
          options={toOptions(installTypes)}
          value={row.installType}
          onChange={(installType) => onChange({ installType })}
          error={errors.installType}
        />
        {number('qty', 'Qty', 6)}
        {number('azimuth', 'Azimuth (°)', 3)}
        {number('pitch', 'Pitch (°)', 2)}
      </FieldGrid>
      <Typography variant="body2" sx={{ mt: 1.5 }}>
        <b>{formatNumber(totals.kw)}</b> kW DC · <b>{formatNumber(totals.kwh)}</b> kWh a year ·{' '}
        <b>{formatLoss(row.losses)}</b> system loss
        {!props.hideCosts && (
          <>
            {' '}
            · Net cost <b>{formatCurrency(totals.cost)}</b>
          </>
        )}
      </Typography>
    </Box>
  )
}
