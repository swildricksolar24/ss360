import { useSyncExternalStore } from 'react'

const key = 'ss360.proposalLayout'
const listeners = new Set<() => void>()
/** The open proposal's, so its unsaved changes are asked about first. */
let guard: ((change: () => void) => void) | null = null

function read() {
  try {
    return localStorage.getItem(key) === 'workspace'
  } catch {
    return false // Storage can be blocked. Proposals then stay in the classic layout.
  }
}

/** From the Account drop-down. An open proposal changes right away, once its changes are settled. */
export function setNewLayout(next: boolean) {
  const change = () => {
    try {
      localStorage.setItem(key, next ? 'workspace' : 'classic')
    } catch {
      // See read.
    }
    listeners.forEach((listener) => listener())
  }
  if (guard) guard(change)
  else change()
}

/** Runs before a change of layout, until the answer is called. */
export function guardLayoutChange(ask: NonNullable<typeof guard>) {
  guard = ask
  return () => {
    if (guard === ask) guard = null
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Whether proposals open in the new workspace layout (the Figma "Creating Proposal - 2.0" frames) or the
 * classic one. Kept in this browser, so the choice carries from one proposal to the next.
 */
export const useNewLayout = () => useSyncExternalStore(subscribe, read)
