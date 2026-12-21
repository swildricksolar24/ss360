import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

/**
 * An error message, matching the ST "Error" component: a small × and the message in Tiny
 * Regular, System Red (the red comes from the surrounding helper text). The × also means the
 * error is not shown by color alone.
 */
export function FieldError({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
      <CloseIcon aria-hidden sx={{ fontSize: 'inherit' }} />
      {children}
    </Box>
  )
}
