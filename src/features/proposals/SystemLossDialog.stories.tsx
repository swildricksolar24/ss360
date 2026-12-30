import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { SystemLossDialog } from './SystemLossDialog'

/** What an array loses to dirt, shade, wiring and so on (live: Calculate System Loss). */
const meta = {
  title: 'Pages/Dealer/Account/System Loss Window',
  component: SystemLossDialog,
  args: { array: 'Array 1', onSave: () => {}, onClose: () => {} },
} satisfies Meta<typeof SystemLossDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Standard: Story = {}
/** On a saved proposal that has plans. */
export const ClearsPlans: Story = { args: { clearsPlans: true } }
export const NotAPercentage: Story = {
  play: async () => {
    const snow = await screen.findByRole('textbox', { name: /^Snow/ })
    await userEvent.clear(snow)
    await userEvent.type(snow, '150')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await expect(await screen.findByText('Enter 0 to 100')).toBeVisible()
  },
}
