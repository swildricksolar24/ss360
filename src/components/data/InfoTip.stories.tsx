import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { InfoTip } from './InfoTip'

const meta = {
  title: 'Components/Data/InfoTip',
  component: InfoTip,
  args: { label: 'About Critter guard', children: 'Mesh around the panels that keeps birds out.' },
} satisfies Meta<typeof InfoTip>

export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}
/** A click holds it open. */
export const Open: Story = {
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'About Critter guard' }))
    await expect(await screen.findByRole('tooltip')).toBeInTheDocument()
  },
}
