import Link from '@mui/material/Link'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'

/** A link inside a table cell, e.g. an account name that opens the account. */
export function TableLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link component={RouterLink} to={to} color="info.main" underline="hover" sx={{ fontWeight: 600 }}>
      {children}
    </Link>
  )
}
