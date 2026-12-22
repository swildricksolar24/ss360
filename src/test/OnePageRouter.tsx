import { useState, type ReactNode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'

/** The app's kind of router with a single page in it. */
export function OnePageRouter({ children }: { children: ReactNode }) {
  const [router] = useState(() => createMemoryRouter([{ path: '*', element: children }]))
  return <RouterProvider router={router} />
}
