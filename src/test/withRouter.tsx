import type { Decorator } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router'

/** Storybook decorator: pages use router links, so stories need a router around them. */
export const withRouter =
  (path = '/'): Decorator =>
  (Story) => (
    <MemoryRouter initialEntries={[path]}>
      <Story />
    </MemoryRouter>
  )
