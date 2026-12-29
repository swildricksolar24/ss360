import Link from '@mui/material/Link'
import type { ReactNode } from 'react'

export interface TableButtonProps {
  onClick: () => void
  /** Opened by a click anywhere on its row, in a <DataTable rowOpensLink>. */
  opensRow?: boolean
  /** Plain text, for a long cell such as a note. The row's hover still shows it opens. */
  quiet?: boolean
  children: ReactNode
}

/** Looks like `TableLink`, for a cell that opens something on the same page, e.g. a file's preview. */
export function TableButton({ onClick, opensRow = false, quiet = false, children }: TableButtonProps) {
  return (
    <Link
      component="button"
      type="button"
      color={quiet ? 'inherit' : 'info.main'}
      underline="hover"
      onClick={onClick}
      data-opens-row={opensRow || undefined}
      sx={{ typography: 'body1', fontWeight: quiet ? 400 : 600, textAlign: 'left' }}
    >
      {children}
    </Link>
  )
}
