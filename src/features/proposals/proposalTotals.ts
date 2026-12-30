import type { ProposalCatalog } from '../../api/types'
import { parseNumber } from '../../lib/parseNumber'
import { itemLists, pickedItems, type ArrayRow, type ProposalForm } from './newProposal'
import { lossFactor } from './systemLoss'
import { warrantiesOf } from './warranties'

// The prototype's own estimates, so the numbers move as the form is filled in. When the real API is
// connected, use the portal's figures: it works them out with rules this doesn't know.

const typed = (text: string) => parseNumber(text) || 0

/** Most sun facing south (180°). The steeper the panels, the more their direction matters. */
function sunShare(azimuth: number, pitch: number) {
  const awayFromSouth = (1 - Math.cos(((azimuth - 180) * Math.PI) / 180)) / 2
  return 1 - 0.3 * awayFromSouth * Math.min(pitch / 20, 1.5)
}

export function arrayTotals(row: ArrayRow, panelModel: string, catalog: ProposalCatalog) {
  const qty = Number(row.qty)
  const kw = (qty * (catalog.panelWatts[panelModel] ?? 0)) / 1000
  return {
    qty,
    kw,
    kwh: Math.round(
      kw * catalog.kwhPerKw * sunShare(typed(row.azimuth), typed(row.pitch)) * lossFactor(row.losses),
    ),
    cost: qty * (catalog.assemblyPrice[row.assembly] ?? 0),
  }
}

export function proposalTotals(form: ProposalForm, catalog: ProposalCatalog) {
  const arrays = form.arrays.map((row) => arrayTotals(row, form.panelModel, catalog))
  const sum = (part: 'qty' | 'kw' | 'kwh' | 'cost') => arrays.reduce((total, a) => total + a[part], 0)
  const items = itemLists
    .flatMap((list) => pickedItems(catalog[list], form[list]))
    .reduce((total, { item, qty }) => total + item.price * qty, 0)
  const kw = sum('kw')
  const watts = kw * 1000
  const systemCost = sum('cost')
  const warranties = warrantiesOf(form, catalog, kw)
  const warrantyCost = warranties.reduce((total, w) => total + w.cost, 0)
  // On the live portal too, the warranties are in the base cost.
  const baseCost = systemCost + items + warrantyCost
  const extraCost = catalog.fees.reduce((total, fee) => total + fee.amount, 0)
  // Only one of the two is filled in: either way to say the same commission.
  const commission = typed(form.perWatt) * watts + typed(form.lumpSum)
  return {
    panels: sum('qty'),
    kw,
    kwh: sum('kwh'),
    systemCost,
    warranties,
    warrantyCost,
    baseCost,
    extraCost,
    commission,
    /** Per watt, or null without panels. */
    basePpw: watts ? (baseCost + extraCost) / watts : null,
    systemPpw: watts ? (baseCost + extraCost + commission) / watts : null,
  }
}
export type ProposalTotals = ReturnType<typeof proposalTotals>

/** How many panels would make a share of the site's yearly usage. null when there's nothing to go on. */
export function recommendedPanels(
  form: ProposalForm,
  catalog: ProposalCatalog,
  usageKwh: number,
  offset: number,
) {
  const each = ((catalog.panelWatts[form.panelModel] ?? 0) / 1000) * catalog.kwhPerKw
  return each && usageKwh ? Math.ceil((usageKwh * offset) / 100 / each) : null
}

/** How big the inverter is, for its breaker. Small ones on each panel add up to about the panels less 30%. */
export const inverterSize = (model: string, catalog: ProposalCatalog, kw: number) =>
  kw ? (catalog.inverterKw[model] ?? kw / 1.3) : null

/** The inverter in use: the one picked, or the smallest that is big enough for the panels. */
export function inverterFor(form: ProposalForm, models: string[], catalog: ProposalCatalog, kw: number) {
  if (!form.autoInverter || !kw) return form.inverterModel
  // Panels rarely all peak at once, so an inverter can be about 30% smaller than they are.
  return (
    models.find((m) => (catalog.inverterKw[m] ?? Infinity) * 1.3 >= kw) ?? models.at(-1) ?? form.inverterModel
  )
}
