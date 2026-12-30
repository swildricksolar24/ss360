import type { ProposalCatalog, WarrantyKind, WarrantyTerms } from '../../api/types'
import { pickedItems, type ProposalForm } from './newProposal'

/** One thing with a warranty of its own. */
export interface Warranty {
  /** What it's kept under: 'roof', or a battery's id. */
  id: string
  group: 'equipment' | 'installer'
  covers: string
  /** For a battery, which one. */
  itemName?: string
  terms: WarrantyTerms
  /** A longer one than the standard was picked. */
  extended: boolean
  years: number
  cost: number
  /** For one that goes by the system's size: dollars for each kW. */
  perKw?: number
}

const groups = {
  equipment: { standard: 'Manufacturer Warranty', extended: 'Extended Parts & Labor' },
  installer: { standard: 'Standard', extended: 'Extended' },
} as const
/** What the live portal calls each type. */
export const warrantyTypeName = (group: Warranty['group'], extended: boolean) =>
  groups[group][extended ? 'extended' : 'standard']

/** Every warranty on a proposal, with what it costs. Standard ones are free. */
export function warrantiesOf(form: ProposalForm, catalog: ProposalCatalog, kw: number): Warranty[] {
  const one = (
    group: Warranty['group'],
    id: string,
    kind: WarrantyKind,
    covers: string,
    itemName?: string,
  ) => {
    const terms = catalog.warranties[kind]
    const picked = terms.extended.find((t) => t.years === form.extendedWarranties[id])
    const price = picked?.cost ?? 0
    return {
      id,
      group,
      covers,
      itemName,
      terms,
      extended: picked !== undefined,
      years: picked?.years ?? terms.standardYears,
      // The live portal prices the installer's by the system's size, to the dollar.
      cost: group === 'installer' ? Math.round(price * kw) : price,
      perKw: group === 'installer' && picked ? price : undefined,
    }
  }
  const hasPanels = form.arrays.length > 0
  return [
    ...(hasPanels ? [one('equipment', 'panel', 'panel', 'Panel')] : []),
    ...pickedItems(catalog.batteries, form.batteries).map(({ item }) =>
      one('equipment', item.id, 'battery', 'Battery', item.name),
    ),
    ...(hasPanels ? [one('equipment', 'inverter', 'inverter', 'Inverter')] : []),
    one('installer', 'roof', 'roof', 'Roof Penetration'),
    one('installer', 'workmanship', 'workmanship', 'Workmanship'),
    one('installer', 'racking', 'racking', 'Racking'),
  ]
}
