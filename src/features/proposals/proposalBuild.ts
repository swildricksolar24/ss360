import type { ProposalCatalog, SavedProposal, Site } from '../../api/types'
import { itemLists, pickedItems, type ItemList, type ProposalForm } from './newProposal'
import type { ProposalTotals } from './proposalTotals'

/** Everything the proposal is made of, for the build panel. No prices: those are on the page itself. */
export interface ProposalBuild {
  panels: { name: string; qty: number } | null
  inverter: string | null
  arrays: { number: number; qty: number; installType: string; azimuth: number; pitch: number }[]
  items: Record<ItemList, { name: string; qty: number }[]>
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
  return {
    panels: totals.panels ? { name: form.panelModel || 'Panels', qty: totals.panels } : null,
    inverter: form.arrays.length ? inverter || null : null,
    arrays: form.arrays
      .map((a, i) => ({
        number: i + 1,
        qty: Number(a.qty) || 0,
        installType: a.installType,
        azimuth: Number(a.azimuth) || 0,
        pitch: Number(a.pitch) || 0,
      }))
      .filter((a) => a.qty > 0),
    items: { batteries: items('batteries'), adders: items('adders'), mainService: items('mainService') },
    kw: totals.kw,
    productionKwh: totals.kwh,
    usageKwh: site.usageKwh,
  }
}

export function buildFromSaved(
  { breakdown, equipment, productionKwh }: SavedProposal,
  site: Site,
): ProposalBuild {
  const part = (name: string) => equipment.find((e) => e.part === name)
  const panel = part('Panel')
  return {
    panels: panel ? { name: panel.name, qty: panel.qty } : null,
    inverter: part('Inverter')?.name ?? null,
    arrays: breakdown.arrays.map((a, i) => ({ ...a, number: i + 1 })),
    items: breakdown,
    kw: Math.round(breakdown.arrays.reduce((sum, a) => sum + a.kw, 0) * 100) / 100,
    productionKwh,
    usageKwh: site.usageKwh,
  }
}

export const hasEquipment = (build: ProposalBuild) =>
  build.panels !== null || itemLists.some((list) => build.items[list].length > 0)
