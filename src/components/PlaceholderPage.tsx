import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'

export interface PlaceholderPageProps {
  title: string
  description?: string
  children?: ReactNode
}

/** Stand-in for a portal page that hasn't been redesigned yet. */
export function PlaceholderPage({ title, description, children }: PlaceholderPageProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h2" component="h1">
          {title}
        </Typography>
        {description && (
          <Typography variant="body1" color="text.secondary">
            {description}
          </Typography>
        )}
      </Box>
      <Card sx={{ p: 4 }}>
        <Typography variant="overline" color="secondary">
          Not redesigned yet
        </Typography>
        <Typography variant="body1" color="text.secondary">
          This page is a placeholder. It will be rebuilt from the live portal and the ST - Design System.
        </Typography>
        {children}
      </Card>
    </Box>
  )
}
