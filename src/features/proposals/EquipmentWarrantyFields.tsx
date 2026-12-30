import Typography from '@mui/material/Typography'
import type { ProposalCatalog } from '../../api/types'
import { FieldGrid, SelectField } from '../../components/form'
import { pickedItems, warrantyYears, type ProposalForm } from './newProposal'

const manufacturer = 'Manufacturer Warranty'
const extended = 'Extended Parts & Labor'
const options = [manufacturer, extended].map((type) => ({ value: type, label: type }))

export interface EquipmentWarrantyFieldsProps {
  form: ProposalForm
  onChange: (update: Partial<ProposalForm>) => void
  catalog: ProposalCatalog
}

/** The warranty on each piece of equipment. As on live, only a battery has a second kind to pick. */
export function EquipmentWarrantyFields({ form, onChange, catalog }: EquipmentWarrantyFieldsProps) {
  const batteries = pickedItems(catalog.batteries, form.batteries)
  const { extendedBatteries } = form
  const only = (label: string, years: number) => (
    <SelectField
      label={label}
      options={options.slice(0, 1)}
      value={manufacturer}
      onChange={() => {}}
      disabled
      helperText={`${years} years`}
    />
  )
  const hasPanels = form.arrays.length > 0
  if (!hasPanels && !batteries.length)
    return (
      <Typography color="textSecondary">Equipment warranties show here once there is equipment.</Typography>
    )
  return (
    <FieldGrid columns={2}>
      {hasPanels && only('Panel', warrantyYears.panel)}
      {batteries.map(({ item }) => (
        <SelectField
          key={item.id}
          label={`Battery: ${item.name}`}
          options={options}
          value={extendedBatteries.includes(item.id) ? extended : manufacturer}
          onChange={(type) => {
            const others = extendedBatteries.filter((id) => id !== item.id)
            onChange({ extendedBatteries: type === extended ? [...others, item.id] : others })
          }}
          helperText={`${warrantyYears.battery} years`}
        />
      ))}
      {hasPanels && only('Inverter', warrantyYears.inverter)}
    </FieldGrid>
  )
}
