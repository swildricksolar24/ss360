import { createContext, useSyncExternalStore } from 'react'

/** How the left menu shows: with names, as icons, or as icons that open over the page on hover. */
export type MenuMode = 'open' | 'minimized' | 'hover'
export const menuModes: { value: MenuMode; label: string }[] = [
  { value: 'open', label: 'Always open' },
  { value: 'minimized', label: 'Icons only' },
  { value: 'hover', label: 'Open on hover' },
]

/** With a second menu on screen, only one of the two is open at a time. */
type OpenMenu = 'section' | 'main' | 'none'

const modeKey = 'ss360-menu'
const openKey = 'ss360-open-menu'
/** Below this both menus start as icons, so the page keeps its room. */
const narrow = '(max-width: 1279.95px)'

const listeners = new Set<() => void>()
/** For when storage is blocked: the menus still work, they just aren't remembered. */
const unsaved = new Map<string, string>()

function read(storage: () => Storage, key: string) {
  try {
    return storage().getItem(key)
  } catch {
    return unsaved.get(key) ?? null
  }
}

function save(storage: () => Storage, key: string, value: string) {
  try {
    storage().setItem(key, value)
  } catch {
    unsaved.set(key, value)
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const query = window.matchMedia(narrow)
  query.addEventListener('change', listener)
  return () => {
    listeners.delete(listener)
    query.removeEventListener('change', listener)
  }
}

function menuMode(): MenuMode {
  const saved = read(() => localStorage, modeKey)
  return saved === 'minimized' || saved === 'hover' ? saved : 'open'
}

function openMenu(): OpenMenu {
  const saved = read(() => sessionStorage, openKey)
  if (saved === 'section' || saved === 'main' || saved === 'none') return saved
  return window.matchMedia(narrow).matches ? 'none' : 'section'
}

/** Remembered in this browser. */
export const setMenuMode = (mode: MenuMode) => save(() => localStorage, modeKey, mode)
export const useMenuMode = () => useSyncExternalStore(subscribe, menuMode)

/** Remembered until the browser tab closes. */
const setOpenMenu = (menu: OpenMenu) => save(() => sessionStorage, openKey, menu)

/** Which menus are icons right now, and a switch for each. */
export function useMenus(hasSection: boolean) {
  const mode = useMenuMode()
  const open = useSyncExternalStore(subscribe, openMenu)
  return {
    mainFolded: hasSection ? open !== 'main' : mode !== 'open',
    sectionFolded: open !== 'section',
    /** Icons that open over the page while the pointer or keyboard is on them. */
    opensOnHover: mode === 'hover',
    toggleMain: () =>
      hasSection
        ? setOpenMenu(open === 'main' ? 'none' : 'main')
        : setMenuMode(mode === 'open' ? 'minimized' : 'open'),
    toggleSection: () => setOpenMenu(open === 'section' ? 'none' : 'section'),
  }
}

/**
 * How the second menu shows around the page: with names, as icons, or not at all (phones). What the
 * menu already offers, the page leaves out.
 */
export const SectionMenuContext = createContext<'open' | 'icons' | 'none'>('none')

/** Whether a menu shortcut should do nothing: while typing, or with a window or list open. */
export function shortcutBlocked(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return true
  const target = event.target as HTMLElement | null
  if (target?.closest?.('input, textarea, select, [contenteditable="true"], [role="combobox"]')) return true
  return document.querySelector('[aria-modal="true"], [role="menu"], [role="listbox"]') !== null
}
