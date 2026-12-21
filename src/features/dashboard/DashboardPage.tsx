import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import { useLocation } from 'react-router'
import { Logo } from '../../components/Logo'
import type { SignInState } from '../auth/sampleAccounts'

/** Landing page after sign-in: the Solar Suite 360 logo and a welcome message. */
export function DashboardPage() {
  const user = useLocation().state as SignInState | null
  const firstName = user?.name?.split(' ')[0]
  const signedInAs = user?.email
    ? `Signed in as ${user.email}${user.role ? ` (${user.role})` : ''}.`
    : 'You are signed in.'

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography variant="h2" component="h1">
        Dashboard
      </Typography>
      <Card
        sx={{
          p: { xs: 4, md: 6 },
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 2,
        }}
      >
        <Logo height={110} />
        <Typography variant="h2" component="p">
          {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {signedInAs} Choose a section from the menu to get started.
        </Typography>
      </Card>
    </Box>
  )
}
