import type { Meta, StoryObj } from '@storybook/react-vite'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '../app/routes'
import { AppShell } from './AppShell'

/** The signed-in frame: Brand Slate top bar, icon sidebar, routed page. */
const meta = {
  title: 'Layout/AppShell',
  component: AppShell,
  parameters: { layout: 'fullscreen' },
  render: (_args, { parameters }) => (
    <RouterProvider
      router={createMemoryRouter(routes, { initialEntries: [parameters.path ?? '/dashboard'] })}
    />
  ),
} satisfies Meta<typeof AppShell>

export default meta
type Story = StoryObj<typeof meta>

export const Dashboard: Story = { parameters: { path: '/dashboard' } }
export const RequestsActive: Story = { parameters: { path: '/requests' } }
