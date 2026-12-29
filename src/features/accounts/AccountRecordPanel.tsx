import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { useId, useState, type ReactNode } from 'react'
import type { AccountRecordTab } from '../../api/accounts'
import type { ActivityEntry } from '../../api/types'
import { formatDateTime } from '../../lib/format'
import { layout, shadow } from '../../theme'

/** What can be done to a record from its window. Left out, the window only shows it. */
export interface RecordActions {
  change: (tab: 'notes' | 'contacts' | 'files' | 'referrals', id: string, change: object) => Promise<void>
  remove: (tab: AccountRecordTab, id: string) => Promise<void>
}

/** The last record given, so the panel keeps showing it while it slides away. */
function useLast<T>(record: T | undefined) {
  const [last, setLast] = useState(record)
  if (record !== undefined && record !== last) setLast(record)
  return last
}

interface PanelProps {
  open: boolean
  title: string
  /** e.g. "Contact", over the title. */
  kind: string
  onClose: () => void
  /** Buttons at the bottom. */
  actions?: ReactNode
  children: ReactNode
}

/** A record of the account's slid in from the right, with everything kept about it. */
function Panel({ open, title, kind, onClose, actions, children }: PanelProps) {
  const titleId = useId()
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': titleId,
          sx: {
            width: { xs: '100%', sm: layout.sidePanelWidth },
            boxShadow: shadow.panel,
            backgroundImage: 'none',
          },
        },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-start', pl: 2.5, pr: 1.5, pt: 2, pb: 1, gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="overline" component="p" sx={{ color: 'text.secondary' }}>
            {kind}
          </Typography>
          <Typography id={titleId} variant="h2" sx={{ overflowWrap: 'anywhere' }}>
            {title}
          </Typography>
        </Box>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <Box sx={{ flex: 1, overflowY: 'auto', px: 2.5, pb: 2.5 }}>{children}</Box>
      {actions && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            px: 2.5,
            py: 2,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          {actions}
        </Box>
      )}
    </Drawer>
  )
}

/** Label over value, one under the other. An empty value says "Not given". */
export function Facts({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <Box component="dl" sx={{ m: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
      {items.map(([label, value]) => {
        const missing = value === '' || value === null || value === undefined
        return (
          <Box key={label}>
            <Box component="dt" sx={{ typography: 'subtitle2', color: 'text.secondary', mb: 0.25 }}>
              {label}
            </Box>
            <Box
              component="dd"
              sx={{
                m: 0,
                overflowWrap: 'anywhere',
                whiteSpace: 'pre-line',
                color: missing ? 'text.secondary' : undefined,
              }}
            >
              {missing ? 'Not given' : value}
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}

interface RecordPanelProps<T> {
  /** The record to show. Left out, the panel is closed. */
  record: T | undefined
  onClose: () => void
}

export function ActivityPanel({ record, onClose }: RecordPanelProps<ActivityEntry>) {
  const entry = useLast(record)
  if (!entry) return null
  return (
    <Panel open={Boolean(record)} kind="Activity" title={entry.activity} onClose={onClose}>
      <Facts
        items={[
          ['Modified By', entry.modifiedBy],
          ['Modified On', formatDateTime(entry.modifiedOn)],
        ]}
      />
    </Panel>
  )
}
