import ChevronRight from '@mui/icons-material/ChevronRight'
import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import { radius, textStyle } from '../../theme'

export interface RecordListItem {
  id: string
  /** Bold first line, e.g. the account name. */
  title: string
  /** Second line, e.g. the rep and document status. */
  detail?: string
  /** Right-hand note, e.g. a date. Hidden on phones. */
  meta?: string
  /** A status chip. */
  status?: ReactNode
  /** Where the row goes. */
  to: string
}

export interface RecordListProps {
  /** Names the list for screen readers. */
  label: string
  items: RecordListItem[]
  /** Shown in a dashed box when there are no items. */
  emptyText: string
}

/** Round 12 list box: a white card of rows that each open a record. */
export function RecordList({ label, items, emptyText }: RecordListProps) {
  if (items.length === 0) {
    return (
      <Box
        sx={{
          p: 2.25,
          textAlign: 'center',
          color: 'text.secondary',
          border: 1,
          borderStyle: 'dashed',
          borderColor: 'divider',
          borderRadius: `${radius.card}px`,
          bgcolor: 'background.paper',
        }}
      >
        {emptyText}
      </Box>
    )
  }
  return (
    <Box
      component="ul"
      aria-label={label}
      sx={{
        listStyle: 'none',
        m: 0,
        px: 1,
        py: 0.25,
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        borderRadius: `${radius.card}px`,
      }}
    >
      {items.map((item, i) => (
        <Box component="li" key={item.id} sx={{ borderTop: i === 0 ? 0 : 1, borderColor: 'divider' }}>
          <Box
            component={RouterLink}
            to={item.to}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              minHeight: 60,
              px: 1,
              py: 1.5,
              borderRadius: `${radius.control}px`,
              color: 'text.primary',
              textDecoration: 'none',
              transition: 'background-color .12s',
              '&:hover': { bgcolor: 'action.hover' },
              '&:focus-visible': {
                outline: 3,
                outlineStyle: 'solid',
                outlineColor: 'st.focus',
                outlineOffset: 0,
              },
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <Box component="span" sx={textStyle.itemTitle}>
                {item.title}
              </Box>
              {item.detail && (
                <Box component="span" sx={{ ...textStyle.small, color: 'text.secondary' }}>
                  {item.detail}
                </Box>
              )}
            </Box>
            {item.meta && (
              <Box
                component="span"
                sx={{
                  ...textStyle.small,
                  color: 'text.secondary',
                  width: 170,
                  flex: 'none',
                  whiteSpace: 'nowrap',
                  textAlign: 'right',
                  display: { xs: 'none', sm: 'block' },
                }}
              >
                {item.meta}
              </Box>
            )}
            {item.status && (
              <Box sx={{ width: { xs: 'auto', sm: 170 }, display: 'flex', justifyContent: 'flex-end' }}>
                {item.status}
              </Box>
            )}
            <ChevronRight fontSize="small" sx={{ color: 'text.secondary', flex: 'none' }} />
          </Box>
        </Box>
      ))}
    </Box>
  )
}
