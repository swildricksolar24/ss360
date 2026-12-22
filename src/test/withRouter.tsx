import type { Decorator } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router'
import { OnePageRouter } from './OnePageRouter'

/** Storybook decorator: pages use router links, so stories need a router around them. */
export const withRouter =
  (path = '/'): Decorator =>
  (Story) => (
    <MemoryRouter initialEntries={[path]}>
      <Story />
    </MemoryRouter>
  )

/** Like withRouter, for pages that ask before leaving: that needs the app's kind of router. */
export const withLeaveRouter: Decorator = (Story) => (
  <OnePageRouter>
    <Story />
  </OnePageRouter>
)
