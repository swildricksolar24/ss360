import type { MainService } from '../../api/types'

/** The breaker sizes sold, in amps. */
const breakers = [
  15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200, 225, 250, 300, 350, 400,
]

/**
 * Power Output: the breaker the inverter feeds the main panel through, in amps. It has to be 25% bigger
 * than the inverter's current at 240 volts, so 11.4 kW needs 60 AMP. Null without an inverter.
 */
export function powerOutput(inverterKw: number | null) {
  if (!inverterKw) return null
  const amps = ((inverterKw * 1000) / 240) * 1.25
  return breakers.find((b) => b >= amps) ?? Math.ceil(amps)
}

/**
 * The most the main panel can take, in amps: 120% of its busbar less its main breaker. An upgrade or a
 * tap on the proposal can raise it.
 */
export const maxBackfeed = (panel: MainService, work: { maxBackfeed?: number }[]) =>
  Math.max(
    0,
    Math.round(panel.busbarRating * 1.2 - panel.mainBreaker),
    ...work.map((item) => item.maxBackfeed ?? 0),
  )
