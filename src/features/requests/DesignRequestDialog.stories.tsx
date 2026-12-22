import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { sites } from '../../mocks/data/dealer'
import { DesignRequestDialog } from './DesignRequestDialog'

/** Asks the design team for a design, from the account page. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Account/Design Request',
  component: DesignRequestDialog,
  args: { customer: sites[0].name, site: sites[0], onSubmit: async () => {}, onClose: () => {} },
} satisfies Meta<typeof DesignRequestDialog>

export default meta
type Story = StoryObj<typeof meta>

export const SolarAndBattery: Story = {}
export const BatteryOnly: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('radio', { name: 'Battery Only' }))
  },
}
export const WithErrors: Story = {
  play: async () => {
    await userEvent.type(await screen.findByRole('textbox', { name: /^Panel Qty/ }), 'lots')
    await userEvent.click(screen.getByRole('button', { name: 'Submit Request' }))
    await expect(await screen.findByText('Enter a whole number, like 24')).toBeInTheDocument()
  },
}
export const SendingFailed: Story = {
  args: { onSubmit: () => Promise.reject(new Error('offline')) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Submit Request' }))
    await expect(await screen.findByText(/Couldn't send the request/)).toBeInTheDocument()
  },
}
