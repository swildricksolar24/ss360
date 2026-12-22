import type { Utility } from '../../api/types'

/**
 * Made-up rate plans and prices for the sample accounts' power companies. The real portal looks up
 * the companies that serve an address.
 */
const arizona = {
  aps: {
    name: 'Arizona Public Service Co',
    ratePlans: ['TOU 4-7pm (R-TOU-E)', 'Fixed (R-1)'],
    pricePerKwh: 0.16,
  },
  srp: {
    name: 'Salt River Project',
    ratePlans: ['Time of Use (sample)', 'Basic (sample)'],
    pricePerKwh: 0.13,
  },
  tep: {
    name: 'Tucson Electric Power',
    ratePlans: ['Time of Use (sample)', 'Basic (sample)'],
    pricePerKwh: 0.15,
  },
} satisfies Record<string, Utility>

const elsewhere: Utility[] = [
  {
    name: 'Sample Power & Light',
    ratePlans: ['Standard (sample)', 'Time of Use (sample)'],
    pricePerKwh: 0.16,
  },
]

/** The plan a sample site is on: its utility's first. */
export const samplePlanFor = (utility: string) =>
  Object.values(arizona).find((u) => u.name === utility)?.ratePlans[0]

export function utilitiesFor(state: string, zip: string): Utility[] {
  if (state !== 'Arizona') return elsewhere
  const { aps, srp, tep } = arizona
  if (zip.startsWith('852')) return [srp, aps, tep]
  if (zip.startsWith('857')) return [tep, aps, srp]
  return [aps, srp, tep]
}
