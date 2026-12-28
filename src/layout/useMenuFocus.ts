import { useSyncExternalStore } from 'react'

/**
 * With an account open there are two side menus, and only one is open at a time, as in House Cue:
 * the account's (the default; the main menu folds to its icons), the main one (the account's folds),
 * or neither (both folded; the default on a window under 1280px wide). Each menu's fold button opens
 * it, folding the other, or folds it; [ is the main menu's key and ] the account's. Kept for the visit.
 */
export type MenuFocus = 'section' | 'main' | 'none'

/** The account menu's key. */
export const sectionShortcut = ']'

const key = 'ss360-menu-focus'
const narrow = '(max-width: 1279px)'
const listeners = new Set<() => void>()

export function getMenuFocus(): MenuFocus {
  let saved: string | null = null
  try {
    saved = sessionStorage.getItem(key)
  } catch {
    // Storage can be blocked. The menus still work, they just aren't kept.
  }
  if (saved === 'section' || saved === 'main' || saved === 'none') return saved
  return window.matchMedia?.(narrow).matches ? 'none' : 'section'
}

function setMenuFocus(focus: MenuFocus) {
  try {
    sessionStorage.setItem(key, focus)
  } catch {
    // See getMenuFocus.
  }
  listeners.forEach((listener) => listener())
}

export const toggleMainMenu = () => setMenuFocus(getMenuFocus() === 'main' ? 'none' : 'main')
export const toggleSectionMenu = () => setMenuFocus(getMenuFocus() === 'section' ? 'none' : 'section')

// Until a fold button is used, the default follows the window's width.
function subscribe(listener: () => void) {
  listeners.add(listener)
  const query = window.matchMedia?.(narrow)
  query?.addEventListener('change', listener)
  return () => {
    listeners.delete(listener)
    query?.removeEventListener('change', listener)
  }
}

export function useMenuFocus(): MenuFocus {
  return useSyncExternalStore(subscribe, getMenuFocus)
}
