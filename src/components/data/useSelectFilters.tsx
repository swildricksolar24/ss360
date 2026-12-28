import { useState, type ReactNode } from 'react'
import { SelectFilter } from './Filters'

const any = 'All'

export interface FilterField<T> {
  label: string
  value: (row: T) => string | null
  /** What to call rows without a value, e.g. "Unassigned". Left out, they can't be picked. */
  none?: string
  /** A choice that's always there, last, even when no row has it. */
  always?: string
}

/** A dropdown per field with "All" and every value the rows have, for a <DataTable>. */
export function useSelectFilters<T>(all: T[], fields: FilterField<T>[]) {
  const [chosen, setChosen] = useState<Partial<Record<string, string>>>({})
  const valueOf = (field: FilterField<T>, row: T) => field.value(row) ?? field.none ?? null
  const rows = all.filter((row) =>
    fields.every((f) => !chosen[f.label] || chosen[f.label] === valueOf(f, row)),
  )
  const filters: ReactNode = fields.map((field) => {
    const values = new Set(all.map((row) => valueOf(field, row)).filter((v) => v !== null))
    const picked = chosen[field.label]
    // Stays in the list when the last row with it is gone, so it's clear why there are none.
    if (picked) values.add(picked)
    return (
      <SelectFilter
        key={field.label}
        label={field.label}
        value={picked ?? any}
        options={[
          any,
          ...[...values].filter((v) => v !== field.always).sort(),
          ...(field.always ? [field.always] : []),
        ].map((value) => ({ value, label: value }))}
        onChange={(value) => setChosen({ ...chosen, [field.label]: value === any ? undefined : value })}
      />
    )
  })
  return {
    rows,
    filters,
    /** What is picked in a dropdown, or nothing for "All". */
    picked: (label: string) => chosen[label],
    active: Object.values(chosen).some(Boolean),
    clear: () => setChosen({}),
  }
}
