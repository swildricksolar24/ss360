import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

export interface ActionBarProps {
  /** For screen readers, e.g. "Form actions". */
  label: string
  /** Pin the bar to the bottom of the screen while the page scrolls. Default true. */
  sticky?: boolean
  /** "changes": dark green, to stand out while there are changes to save. */
  tone?: 'plain' | 'changes'
  children: ReactNode
}

/**
 * The white bar at the bottom of a form or record. What holds it needs
 * `mb: 'calc(-1 * var(--page-pad-bottom, 0px))'`, so it ends at the bottom of the page.
 */
export function ActionBar({ label, sticky = true, tone = 'plain', children }: ActionBarProps) {
  return (
    <Box
      role="group"
      aria-label={label}
      sx={(theme) => ({
        position: sticky ? 'sticky' : 'static',
        // The page's own bottom padding (AppShell) would leave a gap under the bar.
        bottom: 'calc(-1 * var(--page-pad-bottom, 0px))',
        zIndex: theme.zIndex.appBar,
        bgcolor: tone === 'changes' ? 'st.primary' : 'background.paper',
        color: tone === 'changes' ? 'st.onPrimary' : undefined,
        borderTop: 1,
        borderColor: tone === 'changes' ? 'st.primary' : 'divider',
      })}
    >
      {children}
    </Box>
  )
}
