import Box from '@mui/material/Box'
import { radius, textStyle } from '../../theme'

export type StatusTone = 'neutral' | 'success' | 'warning' | 'error' | 'info'

/**
 * Status words used by the portal, and how each one reads. Anything not listed is neutral.
 * Color is kept for states that need attention (minimal color, per the redesign brief).
 */
const tones: Record<string, StatusTone> = {
  Active: 'success',
  Accepted: 'success',
  Approved: 'success',
  Completed: 'success',
  Complete: 'success',
  Done: 'success',
  Paid: 'success',
  Signed: 'success',
  Sold: 'success',
  'Pending Review': 'info',
  'Under Review': 'info',
  New: 'info',
  Ready: 'success',
  Sent: 'info',
  'In Progress': 'info',
  Requested: 'info',
  Scheduled: 'info',
  'Proposal Sent': 'info',
  'Application Sent': 'info',
  'Not Sent': 'warning',
  'Not Done': 'warning',
  Pending: 'warning',
  'Pending Submission': 'warning',
  'Partially Paid': 'warning',
  'Attention Required': 'error',
  Rejected: 'error',
  Declined: 'error',
  Hold: 'warning',
  Invalid: 'error',
  Canceled: 'error',
  Lost: 'error',
  Locked: 'error',
}

/** Round 12 chip colors: green tint for done, green outline for in flight, orange for waiting. */
const styles: Record<StatusTone, Record<string, string>> = {
  neutral: { bgcolor: 'st.pill', color: 'st.soft', borderColor: 'st.pill' },
  success: { bgcolor: 'st.accentBg', color: 'secondary.main', borderColor: 'st.accentBg' },
  info: { bgcolor: 'background.paper', color: 'secondary.main', borderColor: 'st.accentLine' },
  warning: { bgcolor: 'st.warnBg', color: 'warning.main', borderColor: 'st.warnBg' },
  error: { bgcolor: 'st.errorBg', color: 'error.main', borderColor: 'st.errorBg' },
}

export interface StatusChipProps {
  /** Null, or nothing, shows "--". */
  label: string | null
  /** Overrides the tone looked up from the label. */
  tone?: StatusTone
}

/** Round 12 pill chip for a record's status, e.g. "Not Sent" or "Accepted". */
export function StatusChip({ label, tone }: StatusChipProps) {
  if (!label) return '--'
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        minHeight: 24,
        px: 1.25,
        border: 1,
        borderRadius: `${radius.pill}px`,
        ...textStyle.chip,
        ...styles[tone ?? tones[label] ?? 'neutral'],
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </Box>
  )
}
