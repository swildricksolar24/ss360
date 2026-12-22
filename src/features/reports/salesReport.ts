import type { BonusTier, SalesReportRow } from '../../api/types'

export const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** The amounts both reports add up. */
export type Amount = keyof Pick<
  SalesReportRow,
  'kw' | 'grossSale' | 'markup' | 'cos' | 'discount' | 'backCharge' | 'netCommission' | 'paid' | 'pending'
>
const amounts: Amount[] = [
  'kw',
  'grossSale',
  'markup',
  'cos',
  'discount',
  'backCharge',
  'netCommission',
  'paid',
  'pending',
]

export const sum = <K extends string>(rows: Record<K, number>[], key: K) =>
  rows.reduce((total, r) => total + r[key], 0)

/** The bonus for a month: every watt sold, times the rate of the highest tier the month's kW is over. */
const monthlyBonus = (kw: number, tiers: BonusTier[]) =>
  kw * 1000 * Math.max(0, ...tiers.filter((t) => kw > t.overKw).map((t) => t.perWatt))

export interface MonthSummary extends Record<Amount, number> {
  /** e.g. "2026-12" */
  month: string
  monthlyBonus: number
}

/** One line for each month of the year that has approved projects. */
export function monthSummaries(projects: SalesReportRow[], year: string, tiers: BonusTier[]): MonthSummary[] {
  return months.flatMap((_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, '0')}`
    const rows = projects.filter((p) => p.approvedOn.startsWith(month))
    if (rows.length === 0) return []
    const totals = Object.fromEntries(amounts.map((a) => [a, sum(rows, a)])) as Record<Amount, number>
    return [{ month, ...totals, monthlyBonus: monthlyBonus(totals.kw, tiers) }]
  })
}

/** "December" for "2026-12". */
export const monthName = (month: string) => months[Number(month.slice(5, 7)) - 1]
