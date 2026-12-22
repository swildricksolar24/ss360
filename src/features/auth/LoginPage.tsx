import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import { AuthCard, AuthLayout, AuthLinks } from './AuthLayout'
import { EmailField, PasswordField } from './AuthFields'
import { emailProblem } from './authRules'
import {
  sampleAccounts,
  type TypedEmailState,
  type LoginPrefill,
  type PasswordChangedState,
  type SignInState,
} from './sampleAccounts'

/**
 * Login form, with the live portal's fields (Email, Password, Remember Me, Forgot password), plus
 * a link to register, which is a second tab on the live login page.
 * Prototype only: once both fields are valid it opens the dashboard. Nothing is checked or sent.
 */
export function LoginPage() {
  // Each pick from the "Sign in as" helper is a new visit, so the form starts again filled in.
  const location = useLocation()
  const state = location.state as Partial<LoginPrefill & PasswordChangedState> | null
  return (
    <AuthLayout>
      <LoginForm key={location.key} prefill={state?.prefill} passwordChanged={state?.passwordChanged} />
    </AuthLayout>
  )
}

function LoginForm({ prefill, passwordChanged }: Partial<LoginPrefill & PasswordChangedState>) {
  const navigate = useNavigate()
  const [email, setEmail] = useState(prefill?.email ?? '')
  const [password, setPassword] = useState(prefill?.password ?? '')
  const [emailError, setEmailError] = useState<string>()

  // Sign in stays off until both fields have something in them.
  const ready = email.trim() !== '' && password !== ''

  function handleSubmit() {
    const problem = emailProblem(email)
    setEmailError(problem)
    if (problem || !ready) return
    // A sample account's name lets the dashboard greet it; any other email signs in unnamed.
    const sample = sampleAccounts.find((a) => a.email === email.trim().toLowerCase())
    navigate('/dashboard', {
      state: { email: email.trim(), name: sample?.name, role: sample?.role } satisfies SignInState,
    })
  }

  return (
    <AuthCard title="Sign in" text="Welcome to Solar Suite 360" onSubmit={handleSubmit}>
      {passwordChanged && (
        <Alert severity="success">Your password is changed. Sign in with the new one.</Alert>
      )}
      <EmailField value={email} onChange={setEmail} error={emailError} />
      <PasswordField value={password} onChange={setPassword} />

      <FormControlLabel
        control={<Checkbox color="secondary" sx={{ color: 'st.muted' }} />}
        label="Remember me"
        slotProps={{ typography: { variant: 'body2' } }}
        sx={{ alignSelf: 'flex-start' }}
      />

      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        autoFocus={Boolean(prefill?.password)}
        disabled={!ready}
      >
        Sign in
      </Button>

      {/* Account help under the button. */}
      <AuthLinks>
        <Link
          component={RouterLink}
          to="/forgotpassword"
          state={{ email: email.trim() } satisfies TypedEmailState}
          underline="hover"
          variant="subtitle2"
        >
          Forgot password?
        </Link>
        <Typography variant="body2" color="text.secondary">
          New to Solar Suite 360?{' '}
          <Link
            component={RouterLink}
            to="/register"
            state={{ email: email.trim() } satisfies TypedEmailState}
            underline="hover"
            variant="inherit"
            sx={{ fontWeight: 600 }}
          >
            Register for an account
          </Link>
        </Typography>
      </AuthLinks>
    </AuthCard>
  )
}
