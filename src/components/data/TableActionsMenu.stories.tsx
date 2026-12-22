import BlockIcon from '@mui/icons-material/Block'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { TableActionsMenu } from './TableActionsMenu'

/**
 * The "Actions" button at the end of a table's search row. It turns green and counts the checked
 * rows. Pages add their own actions above Download and Manage Columns.
 */
const meta = {
  title: 'Data/TableActionsMenu',
  component: TableActionsMenu,
  args: { selectedCount: 0, onDownload: () => {}, onManageColumns: () => {} },
} satisfies Meta<typeof TableActionsMenu>

export default meta
type Story = StoryObj<typeof meta>

export const NothingChecked: Story = {}
export const RowsChecked: Story = { args: { selectedCount: 2 } }
export const OpenWithPageActions: Story = {
  args: {
    selectedCount: 2,
    actions: [{ label: 'Deactivate', icon: <BlockIcon fontSize="small" />, onSelect: () => {} }],
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Actions (2)' }))
    await expect(await screen.findByRole('menuitem', { name: 'Deactivate' })).toBeInTheDocument()
  },
}
