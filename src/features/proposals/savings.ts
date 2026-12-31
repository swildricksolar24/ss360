import type { CustomerProposal } from '../../api/types'

/** What the estimates assume, as on the live portal: how much more power costs, and less the panels make, each year. */
export const assumptions = { utilityIncrease: 0.04, panelLoss: 0.005, years: 25 } as const

/** How much of a year's sun each month gets in Arizona, January first. Made up to look right. */
const sunByMonth = [0.064, 0.068, 0.088, 0.096, 0.104, 0.101, 0.097, 0.094, 0.087, 0.079, 0.065, 0.057]
export const productionByMonth = (yearlyKwh: number) =>
  sunByMonth.map((share) => Math.round(yearlyKwh * share))

export interface CashFlowYear {
  year: number
  /** The utility's bills if nothing changes. */
  withoutSolar: number
  /** Paying for the system, and the utility for what it doesn't cover. */
  withSolar: number
  /** All that was saved up to the end of this year. */
  savedSoFar: number
}

/** Year by year, what the customer pays with and without the system. Empty without panels or usage. */
export function cashFlow({ system, plan }: Pick<CustomerProposal, 'system' | 'plan'>): CashFlowYear[] {
  if (!system.productionKwh || !system.usageKwh) return []
  let savedSoFar = 0
  return Array.from({ length: assumptions.years }, (_, i) => {
    const price = system.pricePerKwh * (1 + assumptions.utilityIncrease) ** i
    const made = system.productionKwh * (1 - assumptions.panelLoss) ** i
    const withoutSolar = system.usageKwh * price
    const payments =
      plan.monthlyPayment === null
        ? i === 0
          ? plan.netCost
          : 0
        : (i === 0 ? plan.initialInvestment : 0) +
          Math.min(12, Math.max(0, (plan.termMonths ?? 0) - i * 12)) * plan.monthlyPayment
    const withSolar = payments + Math.max(0, system.usageKwh - made) * price
    savedSoFar += withoutSolar - withSolar
    return { year: i + 1, withoutSolar, withSolar, savedSoFar }
  })
}
