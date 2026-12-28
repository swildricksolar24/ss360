import { useSyncExternalStore } from 'react'

/**
 * How the left menu shows on a computer, remembered in this browser (as in House Cue):
 * - open: full width, with names
 * - minimized: icons only
 * - hover: icons only, and it slides open over the page while the pointer is on it or the keyboard is in it
 * Phones and small tablets always get icons, whatever is picked.
 */
export type MenuMode = 'open' | 'minimized' | 'hover'

export const menuModes: { value: MenuMode; label: string }[] = [
  { value: 'open', label: 'Always open' },
  { value: 'minimized', label: 'Minimized' },
  { value: 'hover', label: 'Expand on hover' },
]

/** The key that switches between open and minimized. */
export const menuShortcut = '['

const storageKey = 'ss360-menu'
const listeners = new Set<() => void>()

function read(): MenuMode {
  try {
    const saved = localStorage.getItem(storageKey)
    return saved === 'minimized' || saved === 'hover' ? saved : 'open'
  } catch {
    return 'open' // Storage can be blocked. The menu still works, it just isn't remembered.
  }
}

/** Every menu on screen follows, and the choice is kept for next time. */
export function setMenuMode(mode: MenuMode) {
  try {
    localStorage.setItem(storageKey, mode)
  } catch {
    // See read.
  }
  listeners.forEach((listener) => listener())
}

/** The menu's button and the [ key: open ↔ minimized. From "expand on hover" it stays open. */
export const toggleMenu = () => setMenuMode(read() === 'open' ? 'minimized' : 'open')

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Another tab may change it too.
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function useMenuMode(): MenuMode {
  return useSyncExternalStore(subscribe, read)
}
