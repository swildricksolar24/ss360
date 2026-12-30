import type { ProposalCatalog, ProposalItem, SavedProposal, Site } from '../../api/types'
import { itemLists, pickedItems, type ItemList, type ProposalForm } from './newProposal'
import type { ProposalTotals } from './proposalTotals'

/** Everything the proposal is made of, for the build panel. */
export interface ProposalBuild {
  panels: { name: string; qty: number } | null
  inverter: string | null
  /** How many panels each has, for the drawing. */
  arrays: number[]
  items: Record<ItemList, { name: string; qty: number }[]>
  /** What each part costs. */
  costs: Record<'system' | ItemList, number>
  kw: number
  /** In a year. */
  productionKwh: number
  usageKwh: number
}

/** The build as the form is right now, saved or not. */
export function buildFromForm(
  form: ProposalForm,
  totals: ProposalTotals,
  inverter: string,
  catalog: ProposalCatalog,
  site: Site,
): ProposalBuild {
  const items = (list: ItemList) =>
    pickedItems(catalog[list], form[list]).map(({ item, qty }) => ({ name: item.name, qty }))
  const cost = (list: ItemList) =>
    pickedItems(catalog[list], form[list]).reduce((sum, { item, qty }) => sum + item.price * qty, 0)
  return {
    panels: totals.panels ? { name: form.panelModel || 'Panels', qty: totals.panels } : null,
    inverter: form.arrays.length ? inverter || null : null,
    arrays: form.arrays.map((a) => Number(a.qty) || 0).filter((qty) => qty > 0),
    items: { batteries: items('batteries'), adders: items('adders'), mainService: items('mainService') },
    costs: {
      system: totals.systemCost,
      batteries: cost('batteries'),
      adders: cost('adders'),
      mainService: cost('mainService'),
    },
    kw: totals.kw,
    productionKwh: totals.kwh,
    usageKwh: site.usageKwh,
  }
}

const costOf = (items: ProposalItem[]) => items.reduce((sum, { price, qty }) => sum + price * qty, 0)

export function buildFromSaved(
  { breakdown, equipment, productionKwh }: SavedProposal,
  site: Site,
): ProposalBuild {
  const part = (name: string) => equipment.find((e) => e.part === name)
  const panel = part('Panel')
  return {
    panels: panel ? { name: panel.name, qty: panel.qty } : null,
    inverter: part('Inverter')?.name ?? null,
    arrays: breakdown.arrays.map((a) => a.qty),
    items: breakdown,
    costs: {
      system: breakdown.arrays.reduce((sum, a) => sum + a.cost, 0),
      batteries: costOf(breakdown.batteries),
      adders: costOf(breakdown.adders),
      mainService: costOf(breakdown.mainService),
    },
    kw: Math.round(breakdown.arrays.reduce((sum, a) => sum + a.kw, 0) * 100) / 100,
    productionKwh,
    usageKwh: site.usageKwh,
  }
}

export const hasEquipment = (build: ProposalBuild) =>
  build.panels !== null || itemLists.some((list) => build.items[list].length > 0)
