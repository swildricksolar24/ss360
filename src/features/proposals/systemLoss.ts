import type { SystemLosses } from '../../api/types'
import { parseNumber } from '../../lib/parseNumber'

/** What keeps an array from making all it could, in the live portal's order, with its standard percentages. */
export const lossCategories = [
  { id: 'soiling', label: 'Soiling', standard: 2 },
  { id: 'shading', label: 'Shading', standard: 3 },
  { id: 'snow', label: 'Snow', standard: 0 },
  { id: 'mismatch', label: 'Mismatch', standard: 2 },
  { id: 'wiring', label: 'Wiring', standard: 2 },
  { id: 'connections', label: 'Connections', standard: 0.5 },
  { id: 'lightDegradation', label: 'Light Induced Degradation', standard: 1.5 },
  { id: 'nameplate', label: 'Nameplate Rating', standard: 1 },
  { id: 'age', label: 'Age', standard: 0 },
  { id: 'availability', label: 'Availability', standard: 3 },
] as const satisfies readonly { id: keyof SystemLosses; label: string; standard: number }[]

export const standardLosses = Object.fromEntries(
  lossCategories.map((c) => [c.id, c.standard]),
) as unknown as SystemLosses

/** What is left of the production after every loss. Each takes its share of what the ones before it left. */
const kept = (losses: SystemLosses) =>
  lossCategories.reduce((left, { id }) => left * (1 - losses[id] / 100), 1)

/** All of them together, in percent. The standard ones make 14.08%, as on live. */
export const totalLoss = (losses: SystemLosses = standardLosses) => (1 - kept(losses)) * 100
export const formatLoss = (losses?: SystemLosses) => `${totalLoss(losses).toFixed(2)}%`

/** How production compares with the standard losses, which the catalog's production figure already has in it. */
export const lossFactor = (losses: SystemLosses = standardLosses) => kept(losses) / kept(standardLosses)

/** Undefined when they are the standard ones, so an array only keeps losses somebody changed. */
export const changedLosses = (losses: SystemLosses): SystemLosses | undefined =>
  lossCategories.every(({ id, standard }) => losses[id] === standard) ? undefined : losses

export type TypedLosses = Record<keyof SystemLosses, string>
export const typedLosses = (losses: SystemLosses = standardLosses) =>
  Object.fromEntries(lossCategories.map(({ id }) => [id, String(losses[id])])) as TypedLosses

/** As numbers, with the ones that aren't 0 to 100. An empty box is 0. */
export function readLosses(typed: TypedLosses) {
  const read = lossCategories.map(({ id }) => [id, parseNumber(typed[id]) ?? 0] as const)
  return {
    losses: Object.fromEntries(read) as unknown as SystemLosses,
    wrong: read.filter(([, n]) => !(n >= 0 && n <= 100)).map(([id]) => id),
  }
}
