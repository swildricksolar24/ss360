import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router'
import { withRouter } from '../../test/withRouter'
import { LoginPage } from './LoginPage'

const meta = {
  title: 'Pages/Login',
  component: LoginPage,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof LoginPage>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { decorators: [withRouter('/login')] }

/** Back from the forgot password flow with a new password. */
export const PasswordChanged: Story = {
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { passwordChanged: true } }]}>
        <Story />
      </MemoryRouter>
    ),
  ],
}
