import type { MonthUsage } from '../../api/types'
import { parseNumber } from '../../lib/parseNumber'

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

export const usageColumns = [
  { id: 'onPeak', label: 'On Peak kWh' },
  { id: 'offPeak', label: 'Off Peak kWh' },
  { id: 'standard', label: 'STD kWh' },
  { id: 'bill', label: 'Bill ($)' },
  { id: 'demandKw', label: 'Demand kW' },
] as const
export type UsageColumn = (typeof usageColumns)[number]['id']

/** One month as typed. */
export type MonthEntry = Record<UsageColumn, string>

const emptyMonth: MonthEntry = { onPeak: '', offPeak: '', standard: '', bill: '', demandKw: '' }
export const emptyYear = () => months.map(() => emptyMonth)

const mapColumns = <T>(value: (column: UsageColumn) => T) =>
  Object.fromEntries(usageColumns.map((c) => [c.id, value(c.id)])) as Record<UsageColumn, T>

export const toEntries = (saved: MonthUsage[]): MonthEntry[] =>
  saved.length ? saved.map((m) => mapColumns((c) => (m[c] === null ? '' : String(m[c])))) : emptyYear()

export const fromEntries = (entries: MonthEntry[]): MonthUsage[] =>
  entries.map((m) => mapColumns((c) => parseNumber(m[c])))

export const isBad = (text: string) => Number.isNaN(parseNumber(text))
export const hasBadEntry = (entries: MonthEntry[]) =>
  entries.some((m) => usageColumns.some((c) => isBad(m[c.id])))

/** A typed number for adding up. Anything that isn't one counts as nothing. */
const amount = (text: string) => parseNumber(text) || 0
export const monthKwh = (m: MonthEntry) => amount(m.onPeak) + amount(m.offPeak) + amount(m.standard)
export const columnTotal = (entries: MonthEntry[], column: UsageColumn) =>
  entries.reduce((sum, m) => sum + amount(m[column]), 0)
