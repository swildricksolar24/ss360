import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { layout } from '../../theme'
import { PageHeader } from './PageHeader'

/**
 * A list page (Accounts, Sites, Proposals): the heading, then a <DataTable fillHeight>. On a laptop
 * or tablet it fills the window, so the heading, the tools and the column headings stay put and only
 * the rows scroll. On a phone it scrolls as a whole. At the user's request.
 */
export function ListPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box
      sx={(theme) => ({
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        [theme.breakpoints.up('sm')]: {
          // Runs into the page's bottom padding, leaving the same gap as at the sides.
          height: `calc(100% + var(--page-pad-bottom, 0px) - ${theme.spacing(3)})`,
          mb: `calc(${theme.spacing(3)} - var(--page-pad-bottom, 0px))`,
          minHeight: layout.listPageMinHeight,
        },
        '@media print': { height: 'auto', mb: 0 },
      })}
    >
      <PageHeader title={title} />
      {children}
    </Box>
  )
}
