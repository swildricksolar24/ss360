import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/montserrat/600.css'
import '@fontsource/montserrat/700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'

/** The prototype runs on the MSW fake API unless VITE_USE_MOCKS is "false". */
async function enableMocks() {
  if (import.meta.env.VITE_USE_MOCKS === 'false') return
  try {
    const { worker } = await import('./mocks/browser')
    await worker.start({
      // Served from the app's base path: / locally, /ss360/ on GitHub Pages.
      serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
      onUnhandledFrame: 'bypass',
      quiet: true,
    })
  } catch (error) {
    // Some browsers (e.g. embedded or private windows) block service workers. Show the app
    // anyway: pages that need sample data will show their error state instead of a blank page.
    console.warn('[ss360] Fake API could not start; sample data will not load.', error)
  }
}

await enableMocks()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
