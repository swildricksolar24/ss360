import { useMemo, useState } from 'react'
import type { Column } from './DataTable'

/** One column's place in a table. The order of the list is the order of the columns. */
export interface ColumnSetting {
  id: string
  visible: boolean
  /** Frozen columns stay on the left while the rest of the table scrolls sideways. */
  frozen: boolean
}

type AnyColumn = Pick<Column<never>, 'id' | 'defaultHidden' | 'defaultFrozen'>

export const defaultSettings = (columns: readonly AnyColumn[]): ColumnSetting[] =>
  columns.map((c) => ({ id: c.id, visible: !c.defaultHidden, frozen: Boolean(c.defaultFrozen) }))

const storageKey = (tableId: string) => `ss360-columns-${tableId}`

function readSaved(tableId: string | undefined): ColumnSetting[] | null {
  if (!tableId) return null
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey(tableId)) ?? 'null')
    if (!Array.isArray(saved)) return null
    return saved
      .filter((s) => typeof s?.id === 'string')
      .map((s) => ({ id: s.id, visible: s.visible === true, frozen: s.frozen === true }))
  } catch {
    return null // Blocked or damaged storage: use the defaults.
  }
}

/** Fits saved settings to today's columns: drops ones that are gone and adds new ones at the end. */
function reconcile(saved: ColumnSetting[] | null, columns: readonly AnyColumn[]): ColumnSetting[] {
  const defaults = defaultSettings(columns)
  if (!saved) return defaults
  const known = saved.filter(
    (s, i) => defaults.some((d) => d.id === s.id) && saved.findIndex((x) => x.id === s.id) === i,
  )
  const merged = [...known, ...defaults.filter((d) => !known.some((s) => s.id === d.id))]
  return merged.some((s) => s.visible) ? merged : defaults
}

/**
 * Which columns a table shows, in what order, and which are frozen. Remembered in this browser
 * under `tableId`; without one, the table always uses its defaults.
 */
export function useColumnSettings<T>(tableId: string | undefined, columns: Column<T>[]) {
  const [saved, setSaved] = useState(() => readSaved(tableId))
  const settings = useMemo(() => reconcile(saved, columns), [saved, columns])

  /** The columns to draw, frozen ones first. */
  const visible = useMemo(() => {
    const shown = settings
      .filter((s) => s.visible)
      .map((s) => ({ column: columns.find((c) => c.id === s.id)!, frozen: s.frozen }))
    return [...shown.filter((s) => s.frozen), ...shown.filter((s) => !s.frozen)]
  }, [settings, columns])

  function save(next: ColumnSetting[]) {
    setSaved(next)
    if (!tableId) return
    try {
      localStorage.setItem(storageKey(tableId), JSON.stringify(next))
    } catch {
      // The choice still applies, it just isn't remembered.
    }
  }

  return {
    settings,
    save,
    visibleColumns: visible.map((v) => v.column),
    frozenCount: visible.filter((v) => v.frozen).length,
  }
}
