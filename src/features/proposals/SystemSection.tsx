import AddIcon from '@mui/icons-material/Add'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { ProposalCatalog, SystemChoices } from '../../api/types'
import { InfoTip } from '../../components/data'
import { SelectField } from '../../components/form'
import { layout } from '../../theme'
import { AutoCheck } from '../sites/AutoSelect'
import { ArrayList } from './ArrayList'
import {
  assembliesFor,
  changeMaker,
  systemTitle,
  withArrayCopy,
  withNewArray,
  type ProposalErrors,
  type ProposalForm,
} from './newProposal'
import { arrayTotals } from './proposalTotals'
import { ProposalSection } from './ProposalSection'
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
  /** e.g. "For 100% Offset Recm. Panel Qty is 20 [8.2 kW]", when there is enough to go on. */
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

  const withOneMore = () =>
    withNewArray(form, choices, { assembly: startAssembly, installType: startInstallType })
  /** The arrays' assemblies, or before there are any, the one the first would have. */
  const inUse = [...new Set((arrays.length ? arrays : withOneMore().arrays).map((r) => r.assembly))].filter(
    (name) => catalog.assemblyInfo[name],
  )

  return (
    <ProposalSection part="system" title={systemTitle} headingLevel={headingLevel}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 3, rowGap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Typography variant="h3">Equipment Details</Typography>
          {inUse.length > 0 && (
            <InfoTip label="About the assembly">
              {inUse.map((name) => (
                <Box key={name} component="span" sx={{ display: 'block', '& + &': { mt: 1 } }}>
                  <Box component="span" sx={{ display: 'block', fontWeight: 600 }}>
                    {name}
                  </Box>
                  {catalog.assemblyInfo[name]}
                </Box>
              ))}
            </InfoTip>
          )}
        </Box>
        <Box sx={{ ml: 'auto', '& .MuiFormControlLabel-root': { whiteSpace: 'normal' } }}>
          <AutoCheck
            text="Auto Select Inverter Quantity"
            on={form.autoInverter}
            // Turning it off keeps the one it had picked.
            onChange={(autoInverter) => set({ autoInverter, inverterModel: inverter })}
            tip="Picks the smallest inverter that is big enough for your panels. Untick it to pick the model yourself."
          />
        </Box>
      </Box>
      <Box
        sx={{
          display: 'grid',
          alignItems: 'start',
          gap: 1.5,
          gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${layout.equipmentListMinWidth}px), 1fr))`,
          [`@container (min-width: ${layout.proposalTwoColumns}px)`]: {
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          },
        }}
      >
        <SelectField
          label="Panel Mfr."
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
          label="Inverter Mfr."
          required
          options={toOptions(Object.keys(choices.inverters))}
          value={form.inverterMaker}
          onChange={(inverterMaker) => onChange(changeMaker(form, { inverterMaker }, choices))}
          error={errors.inverterMaker}
        />
        <SelectField
          label="Inverter Model"
          options={toOptions(choices.inverters[form.inverterMaker])}
          value={inverter}
          onChange={(inverterModel) => set({ inverterModel })}
          disabled={form.autoInverter || !form.inverterMaker}
        />
      </Box>

      {arrays.length > 0 && (
        <ArrayList
          arrays={arrays}
          note={recommendation}
          totals={arrays.map((row) => arrayTotals(row, form.panelModel, catalog))}
          errors={errors.arrays}
          assemblies={assemblies}
          hideCosts={hideCosts}
          onChange={(id, update) =>
            set({ arrays: arrays.map((r) => (r.id === id ? { ...r, ...update } : r)) })
          }
          onLoss={setLosing}
          onCopy={(id) =>
            onChange(
              withArrayCopy(
                form,
                arrays.findIndex((r) => r.id === id),
              ),
            )
          }
          onRemove={(id) => set({ arrays: arrays.filter((r) => r.id !== id) })}
        />
      )}
      {!arrays.length && (
        <Typography color="textSecondary">
          Add an array for each group of panels that faces the same way.
          {recommendation && ` ${recommendation}`}
        </Typography>
      )}
      <Button
        variant="outlined"
        startIcon={<AddIcon />}
        onClick={() => onChange(withOneMore())}
        sx={{ alignSelf: 'flex-start' }}
      >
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
