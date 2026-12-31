import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'

export interface PageHeaderProps {
  title: string
  /** Shown beside the title, like the live portal's "Accounts (24)". */
  count?: number
  subtitle?: ReactNode
  /** Buttons on the right, e.g. "Add Account". */
  actions?: ReactNode
}

/** Every page starts with this: the page's one h1, an optional count, and its main actions. */
export function PageHeader({ title, count, subtitle, actions }: PageHeaderProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
          <Typography variant="h1">{title}</Typography>
          {count !== undefined && (
            <Typography variant="body2" component="span" color="textSecondary" sx={{ fontWeight: 500 }}>
              {count.toLocaleString('en-US')} total
            </Typography>
          )}
        </Box>
        {subtitle && (
          <Typography variant="body1" sx={{ color: 'st.soft', mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && (
        <Box sx={{ display: 'flex', displayPrint: 'none', flexWrap: 'wrap', gap: 1.5 }}>{actions}</Box>
      )}
    </Box>
  )
}
