import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { withRouter } from '../../test/withRouter'
import { AuthLayout } from './AuthLayout'
import { sampleRegistration } from '../../mocks/data/auth'
import { RegisteredView, RegisterView } from './RegisterView'

const nothing = () => {}

/** Register for an account: the form, its error states and the confirmation. */
const meta = {
  title: 'Pages/Register',
  component: AuthLayout,
  parameters: { layout: 'fullscreen' },
  decorators: [withRouter('/register')],
  args: { wide: true },
} satisfies Meta<typeof AuthLayout>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = { args: { children: <RegisterView onSubmit={nothing} /> } }
export const FilledIn: Story = {
  args: { children: <RegisterView initial={sampleRegistration} onSubmit={nothing} /> },
}
export const MissingFields: Story = {
  args: { children: <RegisterView onSubmit={nothing} /> },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Submit application' }))
    await expect(canvas.getByText('Enter your company name')).toBeVisible()
  },
}
export const CouldNotSend: Story = {
  args: { children: <RegisterView initial={sampleRegistration} failed onSubmit={nothing} /> },
}
export const Sent: Story = { args: { wide: false, children: <RegisteredView {...sampleRegistration} /> } }
