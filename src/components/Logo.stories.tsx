import type { Meta, StoryObj } from '@storybook/react-vite'
import { Logo } from './Logo'

const meta = {
  title: 'Components/Logo',
  component: Logo,
} satisfies Meta<typeof Logo>

export default meta
type Story = StoryObj<typeof meta>

/** As it sits at the top of the side menu. */
export const Menu: Story = {}
/** Larger, for the sign-in page. */
export const SignIn: Story = { args: { size: 56 } }
/** The tile alone, for the collapsed menu. */
export const TileOnly: Story = { args: { showName: false } }
