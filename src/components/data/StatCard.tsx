import ButtonBase from '@mui/material/ButtonBase'
import Typography from '@mui/material/Typography'
import { radius, textStyle } from '../../theme'

export interface StatCardProps {
  value: string | number
  label: string
  selected?: boolean
  /** "warning" when the number is work waiting on the dealer: orange number and top edge. */
  tone?: 'default' | 'warning'
  /** Makes the card a toggle button that filters what's below it. */
  onClick?: () => void
}

/**
 * Round 12 count card: the label above a big Montserrat number. A card with work waiting gets an
 * orange number and top edge; zero reads muted. The selected card gets a green ring.
 */
export function StatCard({ value, label, selected = false, tone = 'default', onClick }: StatCardProps) {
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
        transition: 'background-color .12s, border-color .12s',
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
    </ButtonBase>
  )
}
