import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { useId } from 'react'
import { formatDateTime } from '../../lib/format'
import { PlainTable } from './PlainTable'

export interface HistoryEvent {
  activity: string
  on: string
  by: string
}

export interface HistoryDialogProps {
  title: string
  /** In any order. The newest shows first. */
  events: HistoryEvent[]
  onClose: () => void
}

/** What happened to a record, when, and who did it. */
export function HistoryDialog({ title, events, onClose }: HistoryDialogProps) {
  const titleId = useId()
  return (
    <Dialog open onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="sm">
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent>
        <HistoryTable label={title} events={events} />
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  )
}

/** The same list, for a window that has more in it. */
export function HistoryTable({ label, events }: { label: string; events: HistoryEvent[] }) {
  return (
    <PlainTable
      label={label}
      // The last of several at the same moment is the newest.
      rows={events.toReversed().sort((a, b) => b.on.localeCompare(a.on))}
      getRowId={(_, i) => String(i)}
      emptyText="No history available."
      columns={[
        { label: 'Activity', render: (e) => e.activity },
        { label: 'Date & Time', noWrap: true, render: (e) => formatDateTime(e.on) },
        { label: 'Modified By', render: (e) => e.by },
      ]}
    />
  )
}
