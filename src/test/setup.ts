import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { resetSampleChat } from '../mocks/handlers/chat'
import { resetSampleChanges } from '../mocks/handlers/dealer'
import { resetSampleSettings } from '../mocks/handlers/settings'
import { server } from '../mocks/node'

// The first page of a file can take longer than the default second while other files run beside it.
configure({ asyncUtilTimeout: 5000 })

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

// The fake API answers the pages' requests, as it does in the browser.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())

// Vitest globals are off, so Testing Library can't unmount between tests by itself.
// Clearing storage and the <html> scheme class resets the light/dark choice between tests.
afterEach(() => {
  server.resetHandlers()
  resetSampleChanges()
  resetSampleSettings()
  resetSampleChat()
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  document.documentElement.className = ''
})
