import Box from '@mui/material/Box'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { color } from '../theme'
import { Logo } from './Logo'

const meta = {
  title: 'Components/Logo',
  component: Logo,
  args: { height: 56 },
} satisfies Meta<typeof Logo>

export default meta
type Story = StoryObj<typeof meta>

export const Color: Story = { args: { variant: 'color' } }
export const White: Story = {
  args: { variant: 'white' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: color.brandSlate[1000], p: 3, display: 'inline-block' }}>
        <Story />
      </Box>
    ),
  ],
}
