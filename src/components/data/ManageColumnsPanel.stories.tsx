import type { Meta, StoryObj } from '@storybook/react-vite'
import { ManageColumnsPanel } from './ManageColumnsPanel'

const settings = [
  { id: 'number', visible: true, frozen: true },
  { id: 'name', visible: true, frozen: false },
  { id: 'email', visible: false, frozen: false },
  { id: 'status', visible: true, frozen: false },
]

/**
 * Slide-in panel to show, hide, reorder and freeze a table's columns. Drag by the handle, or
 * focus it and use Space and the arrow keys. Nothing changes until Apply.
 */
const meta = {
  title: 'Data/ManageColumnsPanel',
  component: ManageColumnsPanel,
  args: {
    open: true,
    labels: { number: 'Account #', name: 'Name', email: 'Email', status: 'Status' },
    settings,
    defaults: settings,
    onApply: () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof ManageColumnsPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** The last column showing can't be hidden. */
export const OneColumnLeft: Story = {
  args: { settings: settings.map((s) => ({ ...s, visible: s.id === 'name' })) },
}
