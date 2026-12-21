import type { Meta, StoryObj } from '@storybook/react-vite'
import { PlaceholderPage } from './PlaceholderPage'

const meta = {
  title: 'Components/PlaceholderPage',
  component: PlaceholderPage,
  args: { title: 'Orders' },
} satisfies Meta<typeof PlaceholderPage>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithDescription: Story = { args: { description: 'Equipment orders placed by dealers' } }
