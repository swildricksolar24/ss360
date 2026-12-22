import type { Meta, StoryObj } from '@storybook/react-vite'
import { withRouter } from '../../test/withRouter'
import { AuthLayout } from './AuthLayout'
import { CheckEmailView, ForgotPasswordView } from './ForgotPasswordView'
import { LinkExpiredView, ResetPasswordView } from './ResetPasswordView'

const nothing = () => {}
const email = 'dana.dealer@example.com'
const checkEmail = { email, sampleLink: '/resetpassword', onResend: nothing, onChangeEmail: nothing }

/** Every step of the forgot password flow, in order. */
const meta = {
  title: 'Pages/Forgot password',
  component: AuthLayout,
  parameters: { layout: 'fullscreen' },
  decorators: [withRouter('/forgotpassword')],
} satisfies Meta<typeof AuthLayout>

export default meta
type Story = StoryObj<typeof meta>

export const AskForEmail: Story = {
  args: { children: <ForgotPasswordView initialEmail={email} onSend={nothing} /> },
}
export const CouldNotSend: Story = {
  args: { children: <ForgotPasswordView initialEmail={email} failed onSend={nothing} /> },
}
export const CheckYourEmail: Story = { args: { children: <CheckEmailView {...checkEmail} /> } }
export const SentAgain: Story = { args: { children: <CheckEmailView {...checkEmail} resent /> } }
export const SetNewPassword: Story = { args: { children: <ResetPasswordView onSave={nothing} /> } }
export const LinkExpired: Story = { args: { children: <LinkExpiredView /> } }
