import CloseIcon from '@mui/icons-material/Close'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Link from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ColorModeToggle } from '../../app/ColorModeToggle'
import { Logo } from '../../components/Logo'
import { useNotYetBuilt } from '../../components/data'
import { size } from '../../theme'
import { HelperMenu } from './HelperMenu'
import { LoginBackdrop } from './LoginBackdrop'
import { sampleAccounts, type LoginPrefill, type SignInState } from './sampleAccounts'

/**
 * The form template's field style (PR #4, form-standard): label above the input in 600 14px,
 * a 6px gap, a 48px input and hints in 14px under it. Switch to its TextField once that merges.
 */
const stackedField = {
  '& .MuiInputLabel-root': {
    position: 'relative',
    transform: 'none',
    typography: 'subtitle2',
    color: 'text.primary',
    mb: 0.75,
  },
  '& .MuiInputLabel-root.Mui-focused': { color: 'text.primary' },
  '& .MuiInputLabel-root.Mui-error': { color: 'error.main' },
  '& .MuiOutlinedInput-root': { minHeight: size.input },
  '& .MuiFormHelperText-root': { typography: 'body2', mx: 0, mt: 0.75 },
} as const

const stackedSlots = { inputLabel: { shrink: true } } as const

/** An error with a small × first, as in the form template, so it isn't shown by color alone. */
function fieldError(message?: string) {
  return (
    message && (
      <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
        <CloseIcon aria-hidden sx={{ fontSize: 'inherit' }} />
        {message}
      </Box>
    )
  )
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Errors {
  email?: string
  password?: string
}

/**
 * Login form, with the live portal's fields (Email, Password, Remember Me, Forgot password), plus a
 * Register link that the live portal doesn't have (flagged for Neal).
 * Prototype only: once both fields are valid it opens the dashboard. Nothing is checked or sent.
 */
export function LoginPage() {
  // Each pick from the "Sign in as" helper is a new visit, so the form starts again filled in.
  const location = useLocation()
  const prefill = (location.state as LoginPrefill | null)?.prefill
  return <LoginForm key={location.key} prefill={prefill} />
}

function LoginForm({ prefill }: { prefill?: LoginPrefill['prefill'] }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState(prefill?.email ?? '')
  const [password, setPassword] = useState(prefill?.password ?? '')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const { show, notice } = useNotYetBuilt()

  // Sign in stays off until both fields have something in them.
  const ready = email.trim() !== '' && password !== ''

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    if (!email.trim()) next.email = 'Enter your email'
    else if (!emailPattern.test(email.trim())) next.email = 'Enter a valid email, like name@company.com'
    if (!password) next.password = 'Enter your password'
    setErrors(next)
    if (next.email || next.password) return
    // A sample account's name lets the dashboard greet it; any other email signs in unnamed.
    const sample = sampleAccounts.find((a) => a.email === email.trim().toLowerCase())
    navigate('/dashboard', {
      state: { email: email.trim(), name: sample?.name, role: sample?.role } satisfies SignInState,
    })
  }

  return (
    <Box
      component="main"
      sx={{
        position: 'relative',
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 3,
        pt: 10,
        bgcolor: 'background.default',
        overflow: 'hidden',
      }}
    >
      <LoginBackdrop />
      {/* Top-right, as in the app's top bar: the prototype's sign-in menu, then light/dark. */}
      <Box sx={{ position: 'absolute', top: 24, right: 24, zIndex: 1, display: 'flex', gap: 1 }}>
        <HelperMenu />
        <ColorModeToggle />
      </Box>

      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: 440,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Logo size={56} />
        </Box>

        <Card
          component="form"
          noValidate
          onSubmit={handleSubmit}
          sx={{ p: 4, display: 'flex', flexDirection: 'column', gap: 2.5 }}
        >
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h1">Sign in</Typography>
            <Typography variant="body1" sx={{ color: 'st.soft', mt: 0.5 }}>
              Welcome to Solar Suite 360
            </Typography>
          </Box>

          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            fullWidth
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={!!errors.email}
            helperText={fieldError(errors.email)}
            slotProps={{ ...stackedSlots, input: { notched: false } }}
            sx={stackedField}
          />
          <TextField
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            fullWidth
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={!!errors.password}
            helperText={fieldError(errors.password)}
            sx={stackedField}
            slotProps={{
              ...stackedSlots,
              input: {
                notched: false,
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((s) => !s)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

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
            autoFocus={Boolean(prefill)}
            disabled={!ready}
          >
            Sign in
          </Button>

          {/* Account help under the button. Neither page is in the prototype yet. */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1,
              pt: 2.5,
              borderTop: 1,
              borderColor: 'divider',
            }}
          >
            <Link
              component="button"
              type="button"
              underline="hover"
              color="secondary"
              variant="subtitle2"
              onClick={() => show('Forgot password')}
            >
              Forgot password?
            </Link>
            <Typography variant="body2" color="text.secondary">
              New to Solar Suite 360?{' '}
              <Link
                component="button"
                type="button"
                underline="hover"
                color="secondary"
                variant="inherit"
                sx={{ fontWeight: 600, verticalAlign: 'baseline' }}
                onClick={() => show('Register for an account')}
              >
                Register for an account
              </Link>
            </Typography>
          </Box>
        </Card>
        {notice}
      </Box>
    </Box>
  )
}
