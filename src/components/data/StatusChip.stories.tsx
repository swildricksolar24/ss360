import Box from '@mui/material/Box'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { StatusChip } from './StatusChip'

/** ST pill chip. The tone comes from the status word; most statuses stay neutral. */
const meta = {
  title: 'Data/StatusChip',
  component: StatusChip,
  args: { label: 'Accepted' },
} satisfies Meta<typeof StatusChip>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const AllTones: Story = {
  render: () => (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
      {['Created', 'Accepted', 'Submitted', 'Not Sent', 'Requires Attention'].map((label) => (
        <StatusChip key={label} label={label} />
      ))}
    </Box>
  ),
}
