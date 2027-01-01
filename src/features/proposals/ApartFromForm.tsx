import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

/** Sits inside the proposal's form but saves on its own: nothing sent or typed here sends the proposal. */
export function ApartFromForm({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{ minWidth: 0 }}
      onSubmit={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (
          event.key === 'Enter' &&
          (event.target as HTMLElement).matches('input[type="text"], input[type="search"]')
        )
          event.preventDefault()
      }}
    >
      {children}
    </Box>
  )
}
