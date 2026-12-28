import Button from '@mui/material/Button'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'

/**
 * The Add Account button, on the dashboard and Accounts. Opens the Add Account page. Switched off (for
 * the DRM, as on live) it is a plain button, since a link can't be.
 */
export function AddAccountButton({ startIcon, disabled }: { startIcon?: ReactNode; disabled?: boolean }) {
  if (disabled)
    return (
      <Button variant="contained" startIcon={startIcon} disabled>
        Add Account
      </Button>
    )
  return (
    <Button variant="contained" startIcon={startIcon} component={RouterLink} to="/accounts/new">
      Add Account
    </Button>
  )
}
