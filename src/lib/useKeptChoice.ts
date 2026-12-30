import { useState } from 'react'

/** A choice of how something is shown, kept in this browser. The first option is the usual one. */
export function useKeptChoice<V extends string>(key: string, options: readonly [V, ...V[]]) {
  const [choice, setChoice] = useState<V>(() => {
    try {
      const kept = localStorage.getItem(key)
      return options.find((o) => o === kept) ?? options[0]
    } catch {
      // Storage can be blocked. The choice then lasts until the page closes.
      return options[0]
    }
  })
  const choose = (next: V) => {
    setChoice(next)
    try {
      localStorage.setItem(key, next)
    } catch {
      // See above.
    }
  }
  return [choice, choose] as const
}
