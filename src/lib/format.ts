/** Display formats used across the portal, matching the live site (e.g. "Oct 26, 2026"). */

const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

/** "Oct 26, 2026", or "--" when there is no date. */
export function formatDate(iso: string | null | undefined): string {
  return iso ? date.format(new Date(iso)) : '--'
}

/** "Oct 13, 2026, 9:52 AM" */
export function formatDateTime(iso: string | null | undefined): string {
  return iso ? dateTime.format(new Date(iso)) : '--'
}

/** "$1,234.50" */
export function formatCurrency(value: number | null | undefined): string {
  return value == null ? '--' : currency.format(value)
}

/** Whole dollars, as on the live portal's reports: "$1,235" */
export const formatDollars = (value: number) => dollars.format(value)

/** "9.60", or "--" for none, as on the live portal's reports. */
export const formatKw = (value: number) => (value ? value.toFixed(2) : '--')

/** "144,000", or "--" for no value. */
export function formatNumber(value: number | null | undefined): string {
  return value == null ? '--' : number.format(value)
}
