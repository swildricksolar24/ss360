import { createBrowserRouter, RouterProvider } from 'react-router'
import { Providers } from './providers'
import { routes } from './routes'

// basename follows Vite's base: / locally, /ss360/ on GitHub Pages (see pages.yml).
const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' })

export function App() {
  return (
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  )
}
