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
import { useNavigate } from 'react-router'
import { ColorModeToggle } from '../../app/ColorModeToggle'
import { Logo } from '../../components/Logo'
import type { SignInState } from './sampleAccounts'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Errors {
  email?: string
  password?: string
}

/**
 * Login form, with the live portal's fields (Email, Password, Remember Me, Forgot password).
 * Prototype only: once both fields are valid it opens the dashboard. Nothing is checked or sent.
 */
export function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Errors>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    if (!email.trim()) next.email = 'Enter your email'
    else if (!emailPattern.test(email.trim())) next.email = 'Enter a valid email, like name@company.com'
    if (!password) next.password = 'Enter your password'
    setErrors(next)
    if (next.email || next.password) return
    navigate('/dashboard', { state: { email: email.trim() } satisfies SignInState })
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
      }}
    >
      {/* Light/dark switch, top-right. The prototype helper floats over every page (RootLayout). */}
      <ColorModeToggle color="default" sx={{ position: 'absolute', top: 24, right: 24 }} />

      <Box sx={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Logo height={88} />
        </Box>

        <Card
          component="form"
          noValidate
          onSubmit={handleSubmit}
          sx={{ p: 4, display: 'flex', flexDirection: 'column', gap: 2.5 }}
        >
          <Box>
            <Typography variant="h2" component="h1">
              Sign in
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Use your dealer portal account.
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
            helperText={errors.email}
          />
          <TextField
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            fullWidth
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={!!errors.password}
            helperText={errors.password}
            slotProps={{
              input: {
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

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <FormControlLabel control={<Checkbox color="secondary" />} label="Remember me" />
            <Link href="#" underline="hover" color="info.main" variant="subtitle2">
              Forgot password?
            </Link>
          </Box>

          <Button type="submit" variant="contained" size="large" fullWidth>
            Sign In
          </Button>
        </Card>
      </Box>
    </Box>
  )
}
