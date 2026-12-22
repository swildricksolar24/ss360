import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { AuthCard, AuthLinks, BackToSignIn } from './AuthLayout'
import { PasswordField } from './AuthFields'
import { minPasswordLength } from './authRules'

export interface ResetPasswordViewProps {
  saving?: boolean
  failed?: boolean
  onSave: (password: string) => void
}

/** Step 3, from the emailed link: choose a new password. */
export function ResetPasswordView({ saving, failed, onSave }: ResetPasswordViewProps) {
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [errors, setErrors] = useState<{ password?: string; again?: string }>({})

  function handleSubmit() {
    const next: typeof errors = {}
    if (password.length < minPasswordLength) next.password = `Use at least ${minPasswordLength} characters`
    else if (again !== password) next.again = "The passwords don't match"
    setErrors(next)
    if (!next.password && !next.again) onSave(password)
  }

  return (
    <AuthCard
      title="Set a new password"
      text="You'll use it the next time you sign in."
      onSubmit={handleSubmit}
    >
      {failed && (
        <Alert severity="error">Couldn't save your password. Check your connection and try again.</Alert>
      )}
      <PasswordField
        label="New password"
        autoComplete="new-password"
        hint={`At least ${minPasswordLength} characters`}
        value={password}
        onChange={setPassword}
        error={errors.password}
      />
      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        value={again}
        onChange={setAgain}
        error={errors.again}
      />
      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        disabled={!password || !again || saving}
      >
        {saving ? 'Saving…' : 'Save new password'}
      </Button>
      <AuthLinks>
        <BackToSignIn />
      </AuthLinks>
    </AuthCard>
  )
}

/** The link is used up, too old or incomplete. */
export function LinkExpiredView() {
  return (
    <AuthCard
      focusTitle
      title="This link has expired"
      text="Reset links work once and only for a short time. Send yourself a new one."
    >
      <Button component={RouterLink} to="/forgotpassword" variant="contained" size="large" fullWidth>
        Get a new link
      </Button>
      <AuthLinks>
        <BackToSignIn />
      </AuthLinks>
    </AuthCard>
  )
}
