import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormHelperText from '@mui/material/FormHelperText'
import { useId, type ReactNode } from 'react'
import type { PlanChoice, SystemChoices } from '../../api/types'
import { FieldGrid, FormSection, SelectField, TextField } from '../../components/form'
import type { DefaultsForm, Markup } from './systemDefaults'

// What a new proposal starts with. Settings → System and Add User → System Settings share these fields.

const markupTypes = [
  { value: 'percent', label: 'Percentage (%)' },
  { value: 'costPerWatt', label: 'Cost Per Watt (CPW)' },
]
const toOptions = (names: readonly string[] = []) => names.map((name) => ({ value: name, label: name }))

interface DefaultsProps {
  set: DefaultsForm
  onChange: (update: Partial<DefaultsForm>) => void
  headingLevel?: 2 | 3
  /** First in the card. */
  children?: ReactNode
}

export function UseDefaultsCheckbox({ set, onChange: change }: DefaultsProps) {
  return (
    <FormControlLabel
      label="Use Default Settings for New Proposals"
      control={
        <Checkbox checked={set.useForNew} onChange={(event) => change({ useForNew: event.target.checked })} />
      }
      sx={{ alignSelf: 'flex-start' }}
    />
  )
}

export function MarkupSection({
  set,
  onChange: change,
  problem,
  headingLevel,
  children,
}: DefaultsProps & { problem: (field: Markup) => string | undefined }) {
  const hideId = useId()
  const markup = (field: Markup, label: string) => (
    <TextField
      label={label}
      value={set[field]}
      onChange={(event) => change({ [field]: event.target.value })}
      error={problem(field)}
      slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 5 } }}
    />
  )

  return (
    <FormSection title="Markup" headingLevel={headingLevel}>
      {children}
      <FieldGrid>
        <SelectField
          label="System Markup Type"
          options={markupTypes}
          value={set.markupType}
          onChange={(type) => change({ markupType: type as DefaultsForm['markupType'] })}
        />
        {markup('systemMarkup', set.markupType === 'percent' ? 'System (%)' : 'System ($ per watt)')}
        {markup('batteryMarkup', 'Battery (%)')}
        {markup('addersMarkup', 'Adders (%)')}
        {markup('mainServiceMarkup', 'Main Service (%)')}
      </FieldGrid>
      <Box>
        <FormControlLabel
          label="Hide All Equipment Costs from User"
          control={
            <Checkbox
              checked={set.hideCosts}
              onChange={(event) => change({ hideCosts: event.target.checked })}
              slotProps={{ input: { 'aria-describedby': hideId } }}
            />
          }
        />
        <FormHelperText id={hideId} sx={{ mx: 0, mt: 0, typography: 'body2' }}>
          Permanently hides all equipment and assembly costs from users.
        </FormHelperText>
      </Box>
    </FormSection>
  )
}

/** Default Equipment, then the solar and add-on plans. */
export function EquipmentSections({
  set,
  onChange: change,
  choices,
  headingLevel,
  children,
}: DefaultsProps & { choices: SystemChoices }) {
  /** Models and assemblies belong to a manufacturer, so a new one starts on its first of each. */
  function changeMaker(maker: Partial<Pick<DefaultsForm, 'panelMaker' | 'inverterMaker'>>) {
    const { panelMaker, inverterMaker } = { ...set, ...maker }
    change({
      ...maker,
      ...(maker.panelMaker && { panelModel: choices.panels[panelMaker]?.[0] ?? '' }),
      ...(maker.inverterMaker && { inverterModel: choices.inverters[inverterMaker]?.[0] ?? '' }),
      assembly: assembliesFor(panelMaker, inverterMaker)[0] ?? '',
    })
  }
  const assembliesFor = (panelMaker: string, inverterMaker: string) =>
    choices.assemblies
      .filter((a) => a.panelMaker === panelMaker && a.inverterMaker === inverterMaker)
      .map((a) => a.name)

  return (
    <>
      <FormSection title="Default Equipment" headingLevel={headingLevel}>
        {children}
        <FieldGrid columns={2}>
          <SelectField
            label="Panel Manufacturer"
            options={toOptions(Object.keys(choices.panels))}
            value={set.panelMaker}
            onChange={(panelMaker) => changeMaker({ panelMaker })}
          />
          <SelectField
            label="Panel Model"
            options={toOptions(choices.panels[set.panelMaker])}
            value={set.panelModel}
            onChange={(panelModel) => change({ panelModel })}
          />
          <SelectField
            label="Inverter Manufacturer"
            options={toOptions(Object.keys(choices.inverters))}
            value={set.inverterMaker}
            onChange={(inverterMaker) => changeMaker({ inverterMaker })}
          />
          <SelectField
            label="Inverter Model"
            options={toOptions(choices.inverters[set.inverterMaker])}
            value={set.inverterModel}
            onChange={(inverterModel) => change({ inverterModel })}
          />
          <SelectField
            label="Assembly"
            options={toOptions(assembliesFor(set.panelMaker, set.inverterMaker))}
            value={set.assembly}
            onChange={(assembly) => change({ assembly })}
            span="full"
          />
        </FieldGrid>
      </FormSection>
      <PlanSection
        headingLevel={headingLevel}
        title="Default Plan Types (Solar)"
        plans={set.solarPlans}
        choices={choices.plans}
        onChange={(solarPlans) => change({ solarPlans })}
      />
      <PlanSection
        headingLevel={headingLevel}
        title="Default Plan Types (Add-On)"
        plans={set.addOnPlans}
        choices={choices.plans}
        onChange={(addOnPlans) => change({ addOnPlans })}
      />
    </>
  )
}

/** Plans A to D: a lender, then one of its plans. */
function PlanSection(props: {
  title: string
  headingLevel?: 2 | 3
  plans: PlanChoice[]
  choices: SystemChoices['plans']
  onChange: (plans: PlanChoice[]) => void
}) {
  const { plans, choices } = props
  const change = (index: number, plan: PlanChoice) =>
    props.onChange(plans.map((old, i) => (i === index ? plan : old)))
  return (
    <FormSection title={props.title} headingLevel={props.headingLevel}>
      <FieldGrid columns={2}>
        {plans.flatMap((plan, i) => {
          const letter = 'ABCD'[i]
          return [
            <SelectField
              key={`${letter}-company`}
              label={`Plan ${letter} Company`}
              options={[{ value: '', label: 'None' }, ...toOptions(Object.keys(choices))]}
              value={plan.company}
              onChange={(company) => change(i, { company, name: choices[company]?.[0] ?? '' })}
            />,
            <SelectField
              key={`${letter}-name`}
              label={`Plan ${letter} Name`}
              options={toOptions(choices[plan.company])}
              value={plan.name}
              onChange={(name) => change(i, { ...plan, name })}
              disabled={!plan.company}
            />,
          ]
        })}
      </FieldGrid>
    </FormSection>
  )
}
