import ButtonBase from '@mui/material/ButtonBase'
import Typography from '@mui/material/Typography'
import { motion, radius, textStyle } from '../../theme'

export interface StatCardProps {
  value: string | number
  label: string
  selected?: boolean
  /** "warning" when the number is work waiting on the dealer: orange number and top edge. */
  tone?: 'default' | 'warning'
  /** A line under the number about what is in it, e.g. "Oldest accepted Nov 26, 2026" (from House Cue). */
  note?: string
  /** Makes the card a toggle button that filters what's below it. */
  onClick?: () => void
}

/**
 * Round 12 count card: the label above a big Montserrat number. A card with work waiting gets an
 * orange number and top edge; zero reads muted. The selected card gets a green ring.
 */
export function StatCard({ value, label, note, selected = false, tone = 'default', onClick }: StatCardProps) {
  const warning = tone === 'warning'
  const empty = value === 0 || value === '0' || value === '$0.00'
  return (
    <ButtonBase
      onClick={onClick}
      disabled={!onClick}
      aria-pressed={onClick ? selected : undefined}
      sx={{
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        gap: 0.5,
        p: 1.75,
        minWidth: 0,
        width: '100%',
        textAlign: 'left',
        borderRadius: `${radius.card}px`,
        border: 1,
        borderTop: 3,
        borderColor: selected ? 'secondary.main' : warning ? 'st.warnLine' : 'divider',
        borderTopColor: warning ? 'warning.main' : selected ? 'secondary.main' : 'transparent',
        boxShadow: (theme) => (selected ? `inset 0 0 0 1px ${theme.vars!.palette.secondary.main}` : 'none'),
        bgcolor: 'background.paper',
        color: 'text.primary',
        transition: ['background-color', 'border-color', 'box-shadow']
          .map((property) => `${property} ${motion.filter}ms ease`)
          .join(', '),
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        '&.Mui-disabled': { color: 'text.primary' },
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      <Typography component="span" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography
        component="span"
        sx={{
          ...textStyle.number,
          fontVariantNumeric: 'tabular-nums',
          color: warning ? 'warning.main' : empty ? 'text.secondary' : 'text.primary',
        }}
      >
        {value}
      </Typography>
      {note && (
        <Typography component="span" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
          {note}
        </Typography>
      )}
    </ButtonBase>
  )
}
