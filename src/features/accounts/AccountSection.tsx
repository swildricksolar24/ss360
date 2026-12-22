import Box from '@mui/material/Box'
import { useId, type ReactNode } from 'react'
import { SectionTitle } from '../../components/data'
import { textStyle } from '../../theme'
import { accountCard, accountCardPadding } from './accountCard'

export interface AccountSectionProps {
  title: string
  /** Muted text after the title, e.g. which site this is about. */
  aside?: ReactNode
  /** A button across from the title. */
  action?: ReactNode
  children: ReactNode
}

/** One white card on the account page, named by its heading. */
export function AccountSection({ title, aside, action, children }: AccountSectionProps) {
  const titleId = useId()
  return (
    <Box
      component="section"
      aria-labelledby={titleId}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25,
        minWidth: 0,
        ...accountCard,
        p: accountCardPadding,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <SectionTitle id={titleId} title={title} aside={aside} />
        {action}
      </Box>
      {children}
    </Box>
  )
}

export interface FactsProps {
  /** Label and value. An empty value says "Not given". */
  items: [string, ReactNode][]
  /** Columns on wide screens. */
  columns?: 2 | 4
}

/** Label above value, in a grid. */
export function Facts({ items, columns = 4 }: FactsProps) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        pt: 0.5,
        display: 'grid',
        gap: 2,
        gridTemplateColumns: {
          xs: '1fr',
          sm: 'repeat(2, minmax(0, 1fr))',
          lg: `repeat(${columns}, minmax(0, 1fr))`,
        },
      }}
    >
      {items.map(([label, value]) => {
        const missing = value === '' || value === null || value === undefined
        return (
          <Box key={label} sx={{ minWidth: 0 }}>
            <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
              {label}
            </Box>
            <Box
              component="dd"
              sx={{ m: 0, mt: 0.25, overflowWrap: 'anywhere', color: missing ? 'text.secondary' : undefined }}
            >
              {missing ? 'Not given' : value}
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}
