import { useState } from 'react'

const key = 'ss360.proposalLayout'

/**
 * Whether proposals open in the new workspace layout (the Figma "Creating Proposal - 2.0" frames) or the
 * classic one. Kept in this browser, so the choice carries from one proposal to the next.
 */
export function useNewLayout() {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(key) === 'workspace'
    } catch {
      return false
    }
  })
  const set = (next: boolean) => {
    setOn(next)
    try {
      localStorage.setItem(key, next ? 'workspace' : 'classic')
    } catch {
      // Private windows can refuse storage. The choice then lasts until the page closes.
    }
  }
  return [on, set] as const
}
