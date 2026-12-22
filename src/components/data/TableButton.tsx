import Link from '@mui/material/Link'
import type { ReactNode } from 'react'

/** Looks like `TableLink`, for a cell that opens something on the same page, e.g. a file's preview. */
export function TableButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Link
      component="button"
      type="button"
      color="info.main"
      underline="hover"
      onClick={onClick}
      sx={{ typography: 'body1', fontWeight: 600, textAlign: 'left' }}
    >
      {children}
    </Link>
  )
}
