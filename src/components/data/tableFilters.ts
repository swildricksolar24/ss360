import { emptyRange, inRange, type DateRange } from './dateRange'

/*
 * The filters behind <DataTable tools="above">: what can be picked, what is picked, and which rows that leaves.
 */

/** Any number of a column's values, picked as chips, e.g. Status: Active, Inactive. */
export interface PickFilter<T> {
  id: string
  label: string
  value: (row: T) => string | null
  /** What to call rows without a value, e.g. "No order". Left out, they can't be picked. */
  none?: string
  /** A value whose rows stay out of the list until it is picked, e.g. "Hidden". Always offered, last. */
  heldBack?: string
}

/** One choice at a time, e.g. Modified: Any time, Last 7 days... The first (or `initial`) is the default. */
export interface ChoiceFilter<T> {
  id: string
  label: string
  choices: { label: string; test: (row: T) => boolean }[]
  initial?: number
  /**
   * Adds a last choice, "Custom range", with From and To dates that the row's date (from this) must
   * fall between. Either end may be left empty.
   */
  customRange?: (row: T) => string | null
}

/** The words for the custom-range choice. */
export const customRangeLabel = 'Custom range'

export type TableFilter<T> = PickFilter<T> | ChoiceFilter<T>

/** What is picked: the values for each pick filter and the choice for each choice filter. */
export interface FilterState {
  picks: Partial<Record<string, string[]>>
  choices: Partial<Record<string, number>>
  /** The From and To dates of each choice filter's custom range. */
  ranges: Partial<Record<string, DateRange>>
}

export const noFilters: FilterState = { picks: {}, choices: {}, ranges: {} }

export const isChoice = <T>(f: TableFilter<T>): f is ChoiceFilter<T> => 'choices' in f
export const pickValue = <T>(f: PickFilter<T>, row: T) => f.value(row) ?? f.none ?? null
export const choiceOf = <T>(f: ChoiceFilter<T>, state: FilterState) => state.choices[f.id] ?? f.initial ?? 0
export const rangeOf = <T>(f: ChoiceFilter<T>, state: FilterState) => state.ranges[f.id] ?? emptyRange

function passes<T>(f: TableFilter<T>, row: T, state: FilterState) {
  if (isChoice(f)) {
    const at = choiceOf(f, state)
    if (f.customRange && at === f.choices.length) return inRange(f.customRange(row), rangeOf(f, state))
    return f.choices[at]?.test(row) ?? true
  }
  const picked = state.picks[f.id] ?? []
  const value = pickValue(f, row)
  return picked.length === 0 ? !f.heldBack || value !== f.heldBack : picked.includes(value ?? '')
}

/** The rows every filter lets through, leaving out `skip` (to count what each of its chips would show). */
export function applyFilters<T>(rows: T[], filters: TableFilter<T>[], state: FilterState, skip?: string) {
  return rows.filter((row) => filters.every((f) => f.id === skip || passes(f, row, state)))
}

/** How many filters are in use: each picked value, and each choice other than its first. */
export const filtersInUse = <T>(filters: TableFilter<T>[], state: FilterState) =>
  filters.reduce(
    (n, f) =>
      n + (isChoice(f) ? Number(choiceOf(f, state) !== (f.initial ?? 0)) : (state.picks[f.id]?.length ?? 0)),
    0,
  )

const dayMs = 24 * 60 * 60 * 1000
const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Any time, Last 7, 30 and 90 days, and This year, for a column of ISO dates such as Last Modified. */
export function dateChoices<T>(
  date: (row: T) => string | null,
  now = new Date(),
): ChoiceFilter<T>['choices'] {
  const since = (days: number) => {
    const from = isoDay(new Date(now.getTime() - days * dayMs))
    return (row: T) => (date(row)?.slice(0, 10) ?? '') >= from
  }
  return [
    { label: 'Any time', test: () => true },
    { label: 'Last 7 days', test: since(7) },
    { label: 'Last 30 days', test: since(30) },
    { label: 'Last 90 days', test: since(90) },
    { label: 'This year', test: (row) => date(row)?.startsWith(String(now.getFullYear())) ?? false },
  ]
}

/** How a column's two orders read: by date, by number, or by letter. */
export function orderLabels(values: (string | number | null)[]): [asc: string, desc: string] {
  const first = values.find((v) => v !== null && v !== '')
  if (typeof first === 'number') return ['Low to high', 'High to low']
  if (typeof first === 'string' && /^\d{4}-\d{2}-\d{2}/.test(first)) return ['Oldest first', 'Newest first']
  // House Cue's words.
  return ['A–Z, low to high', 'Z–A, high to low']
}

/** For sorting a list by a column's values. */
export function compareValues(
  a: string | number | null,
  b: string | number | null,
  direction: 'asc' | 'desc',
): number {
  if (a === b) return 0
  if (a === null) return 1 // empty values go last in both directions
  if (b === null) return -1
  const ascending =
    typeof a === 'number' && typeof b === 'number'
      ? a - b
      : String(a).localeCompare(String(b), 'en-US', { numeric: true })
  return direction === 'asc' ? ascending : -ascending
}
