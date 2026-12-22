import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { sites } from '../../mocks/data/dealer'
import { SurveyRequestDialog } from './SurveyRequestDialog'

/** Asks for a site survey, from the account page. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Account/Site Survey Request',
  component: SurveyRequestDialog,
  args: { customer: sites[0].name, site: sites[0], onSubmit: async () => {}, onClose: () => {} },
} satisfies Meta<typeof SurveyRequestDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const SendingFailed: Story = {
  args: { onSubmit: () => Promise.reject(new Error('offline')) },
  play: async () => {
    await userEvent.type(await screen.findByRole('textbox', { name: /^Note/ }), 'Call before visiting')
    await userEvent.click(screen.getByRole('button', { name: 'Submit Request' }))
    await expect(await screen.findByText(/Couldn't send the request/)).toBeInTheDocument()
  },
}
