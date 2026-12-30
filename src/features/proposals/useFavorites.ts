import { useState } from 'react'
import type { ItemList } from './newProposal'

const read = (key: string): ReadonlySet<string> => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return new Set(Array.isArray(kept) ? kept.filter((id) => typeof id === 'string') : [])
  } catch {
    // Storage can be blocked, or hold something else. Favorites then last until the page closes.
    return new Set()
  }
}

/** The starred items of one catalog, by id. Kept in this browser: the live portal has no place for them. */
export function useFavorites(list: ItemList) {
  const key = `ss360.favorites.${list}`
  const [favorites, setFavorites] = useState(() => read(key))
  function toggle(id: string) {
    const next = new Set(favorites)
    if (!next.delete(id)) next.add(id)
    setFavorites(next)
    try {
      localStorage.setItem(key, JSON.stringify([...next]))
    } catch {
      // See above.
    }
  }
  return [favorites, toggle] as const
}
