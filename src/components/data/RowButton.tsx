import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import type { ReactNode } from 'react'

export interface RowButtonProps {
  /** For screen readers, e.g. "View Dealer Onboarding Guide". */
  label: string
  /** What it does, or why it's off. */
  tip: string
  disabled?: boolean
  onClick: () => void
  /** A small icon. */
  children: ReactNode
}

/** An icon button at the end of a table row, for a <DataTable>'s `rowActions`. */
export function RowButton({ label, tip, disabled = false, onClick, children }: RowButtonProps) {
  return (
    <Tooltip title={tip} describeChild>
      {/* A disabled button can't show a tip, so the box around it does. */}
      <Box component="span">
        <IconButton size="small" color="secondary" aria-label={label} disabled={disabled} onClick={onClick}>
          {children}
        </IconButton>
      </Box>
    </Tooltip>
  )
}
