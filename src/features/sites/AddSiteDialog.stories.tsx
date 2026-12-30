import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent, waitFor } from 'storybook/test'
import { utilitiesFor } from '../../mocks/data/utilities'
import { AddSiteDialog } from './AddSiteDialog'

/** Adds a site to an account, from the account page. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Account/Add New Site',
  component: AddSiteDialog,
  args: {
    customer: 'Avery Quinn',
    accountNumber: 'C1000101',
    findUtilities: async ({ state, zip }) => utilitiesFor(state, zip),
    onSubmit: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof AddSiteDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Residential: Story = {}
export const Commercial: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('radio', { name: 'Commercial' }))
  },
}
/** The utility comes from the address, and Auto Calculate works out the usage from the bill. */
export const UtilityFromAddress: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('combobox', { name: /^State/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Arizona' }))
    await userEvent.type(screen.getByRole('textbox', { name: /^Zip/ }), '85282')
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: /^Utility/ })).toHaveTextContent('Salt River Project'),
    )
    await userEvent.type(screen.getByRole('textbox', { name: /^Energy Bill/ }), '130')
    await expect(screen.getByRole('textbox', { name: /^Usage/ })).toHaveValue('1000')
  },
}
export const WithErrors: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add Site' }))
    await expect(await screen.findByText('Enter the street address')).toBeInTheDocument()
  },
}
