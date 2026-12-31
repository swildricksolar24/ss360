import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { fillPageAttribute, fillPageSx } from './fillPageSx'
import { PageHeader } from './PageHeader'

/**
 * A list page (Accounts, Sites, Proposals): the heading, then a <DataTable fillHeight>. It fills the
 * window down to where the side menus end, so the heading, the tools and the column headings (or, as cards, "Select all") stay put and
 * only the rows scroll, on a phone too. At the user's request.
 */
export function ListPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box {...fillPageAttribute} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, ...fillPageSx }}>
      <PageHeader title={title} />
      {children}
    </Box>
  )
}
