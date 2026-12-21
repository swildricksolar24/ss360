import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import Link from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { color } from '../../theme'

/**
 * Login, matching the live portal's fields (Email, Password, Remember Me, Forgot password).
 * Prototype only: signing in just opens the dashboard; nothing is checked or sent.
 * Phase 1 restyles this page from the ST - Design System.
 */
export function LoginPage() {
  const navigate = useNavigate()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigate('/dashboard')
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3 }}>
      <Box sx={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="h1" component="p" sx={{ color: color.brandOrange[1000], letterSpacing: 2 }}>
            SOLAR
          </Typography>
          <Typography variant="subtitle2" component="p" color="text.secondary" sx={{ letterSpacing: 6 }}>
            SUITE 360
          </Typography>
        </Box>
        <Card
          component="form"
          onSubmit={handleSubmit}
          sx={{ p: 4, display: 'flex', flexDirection: 'column', gap: 2.5 }}
        >
          <Typography variant="h2" component="h1">
            Sign in
          </Typography>
          <TextField label="Email" type="email" autoComplete="email" fullWidth />
          <TextField label="Password" type="password" autoComplete="current-password" fullWidth />
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <FormControlLabel control={<Checkbox />} label="Remember me" />
            <Link href="#" underline="hover" color="info.main">
              Forgot password?
            </Link>
          </Box>
          <Button type="submit" variant="contained" size="large">
            Sign In
          </Button>
        </Card>
      </Box>
    </Box>
  )
}
