import type { ProposalCatalog, ProposalItem, SavedProposal, Site } from '../../api/types'
import { drawnArrays, type DrawnArray } from './designPicture'
import { hasSystem, itemLists, pickedItems, type ItemList, type ProposalForm } from './newProposal'
import type { ProposalTotals } from './proposalTotals'

/** Everything the proposal is made of, for the build panel. */
export interface ProposalBuild {
  /** Whether it can have panels and an inverter. An add-on can't. */
  hasSystem: boolean
  panels: { name: string; qty: number } | null
  inverter: string | null
  /** For the drawing. */
  arrays: DrawnArray[]
  items: Record<ItemList, { name: string; qty: number }[]>
  /** The longer ones only. */
  warranties: { name: string; years: number }[]
  /** What each part costs. */
  costs: Record<'system' | 'warranty' | ItemList, number>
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
    hasSystem: hasSystem(form.kind),
    panels: totals.panels ? { name: form.panelModel || 'Panels', qty: totals.panels } : null,
    inverter: form.arrays.length ? inverter || null : null,
    arrays: drawnArrays(form.arrays),
    items: { batteries: items('batteries'), adders: items('adders'), mainService: items('mainService') },
    warranties: totals.warranties.filter((w) => w.extended).map((w) => ({ name: w.covers, years: w.years })),
    costs: {
      warranty: totals.warrantyCost,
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
  { content, breakdown, equipment, productionKwh }: SavedProposal,
  site: Site,
): ProposalBuild {
  const part = (name: string) => equipment.find((e) => e.part === name)
  const panel = part('Panel')
  const warranties = [...breakdown.equipmentWarranty, ...breakdown.installerWarranty]
  return {
    hasSystem: hasSystem(content.kind),
    panels: panel ? { name: panel.name, qty: panel.qty } : null,
    inverter: part('Inverter')?.name ?? null,
    arrays: drawnArrays(breakdown.arrays),
    items: breakdown,
    warranties: warranties
      .filter((w) => w.type.startsWith('Extended'))
      .map((w) => ({ name: w.covers, years: w.years })),
    costs: {
      warranty: warranties.reduce((sum, w) => sum + w.cost, 0),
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

/** Whether there is enough to make plans for: panels for solar, anything at all for the other types. */
export const hasEnoughForPlans = (kind: ProposalForm['kind'], build: ProposalBuild) =>
  build.panels !== null || (kind !== 'solar' && itemLists.some((list) => build.items[list].length > 0))
