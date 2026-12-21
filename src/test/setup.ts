import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no matchMedia; MUI's color schemes use it to read the system light/dark setting.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}

// Vitest globals are off, so Testing Library can't unmount between tests by itself.
// Clearing storage and the <html> scheme class resets the light/dark choice between tests.
afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.className = ''
})
