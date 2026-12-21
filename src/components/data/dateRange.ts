export interface DateRange {
  from: string
  to: string
}

export const emptyRange: DateRange = { from: '', to: '' }

/** True when an ISO date falls inside the range (either end may be empty). */
export function inRange(iso: string | null, range: DateRange): boolean {
  if (!range.from && !range.to) return true
  if (!iso) return false
  const day = iso.slice(0, 10)
  return (!range.from || day >= range.from) && (!range.to || day <= range.to)
}
