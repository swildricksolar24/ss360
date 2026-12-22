import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { AuthCard, AuthLinks, BackToSignIn, PrototypeNote } from './AuthLayout'
import { EmailField } from './AuthFields'
import { emailProblem } from './authRules'

interface SendState {
  sending?: boolean
  failed?: boolean
}

const sendFailed = (
  <Alert severity="error">Couldn't send the link. Check your connection and try again.</Alert>
)

export interface ForgotPasswordViewProps extends SendState {
  /** What was typed on the sign-in form, or an address being corrected. */
  initialEmail?: string
  onSend: (email: string) => void
}

/** Step 1: ask for the account's email. */
export function ForgotPasswordView({ initialEmail = '', sending, failed, onSend }: ForgotPasswordViewProps) {
  const [email, setEmail] = useState(initialEmail)
  const [error, setError] = useState<string>()

  function handleSubmit() {
    const problem = emailProblem(email)
    setError(problem)
    if (!problem) onSend(email.trim())
  }

  return (
    <AuthCard
      title="Forgot your password?"
      text="Enter the email for your account and we'll send you a link to reset it."
      onSubmit={handleSubmit}
    >
      {failed && sendFailed}
      <EmailField value={email} onChange={setEmail} error={error} />
      <Button type="submit" variant="contained" size="large" fullWidth disabled={!email.trim() || sending}>
        {sending ? 'Sending…' : 'Send reset link'}
      </Button>
      <AuthLinks>
        <BackToSignIn email={email.trim()} />
      </AuthLinks>
    </AuthCard>
  )
}

export interface CheckEmailViewProps extends SendState {
  email: string
  /** The link was sent again from this step. */
  resent?: boolean
  /** Where the emailed link goes. The prototype sends no email, so it offers the link here. */
  sampleLink: string
  onResend: () => void
  onChangeEmail: () => void
}

/** Step 2: the link is on its way. Doesn't say whether the email has an account. */
export function CheckEmailView({
  email,
  sending,
  failed,
  resent,
  sampleLink,
  onResend,
  onChangeEmail,
}: CheckEmailViewProps) {
  return (
    <>
      <AuthCard
        focusTitle
        title="Check your email"
        text={
          <>
            If there's an account for <strong>{email}</strong>, we've sent it a link to reset the password.
          </>
        }
      >
        {failed && sendFailed}
        {resent && !failed && !sending && <Alert severity="success">We sent the link again.</Alert>}
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
          Can't find it? Check your spam folder, or send it again.
        </Typography>
        <Button variant="outlined" size="large" fullWidth disabled={sending} onClick={onResend}>
          {sending ? 'Sending…' : 'Send it again'}
        </Button>
        <AuthLinks>
          <Link
            component="button"
            type="button"
            underline="hover"
            variant="subtitle2"
            onClick={onChangeEmail}
          >
            Use a different email
          </Link>
          <BackToSignIn email={email} />
        </AuthLinks>
      </AuthCard>

      <PrototypeNote>
        Prototype only: no email is sent.{' '}
        <Link component={RouterLink} to={sampleLink} underline="hover" sx={{ fontWeight: 600 }}>
          Open the reset link
        </Link>
      </PrototypeNote>
    </>
  )
}
