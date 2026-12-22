import { useState } from 'react'

const storageKey = 'ss360-menu'

function readSaved() {
  try {
    return localStorage.getItem(storageKey) === 'minimized'
  } catch {
    return false // Storage can be blocked. The button still works, it just isn't remembered.
  }
}

/** Whether the left menu is minimized to icons, and a switch for it. Remembered in this browser. */
export function useMenuMinimized() {
  const [minimized, setMinimized] = useState(readSaved)

  function toggle() {
    const next = !minimized
    setMinimized(next)
    try {
      localStorage.setItem(storageKey, next ? 'minimized' : 'open')
    } catch {
      // See readSaved.
    }
  }

  return [minimized, toggle] as const
}
