import Box from '@mui/material/Box'
import { radius, size, textStyle } from '../../theme'

export interface CountBadgeProps {
  count: number
  /** Orange, for when something needs attention. */
  warning?: boolean
  /** To sit in the corner of an icon. */
  small?: boolean
}

/**
 * A count, like a notification: a filled circle with the number in it. Orange when something needs
 * attention, pale when there is nothing. Widens for long numbers.
 */
export function CountBadge({ count, warning = false, small = false }: CountBadgeProps) {
  const colors = warning
    ? { bgcolor: 'warning.main', color: 'background.paper' }
    : count
      ? { bgcolor: 'st.primary', color: 'st.onPrimary' }
      : { bgcolor: 'st.total', color: 'st.soft' }
  const height = small ? size.countBadgeSmall : size.countBadge
  return (
    <Box
      component="span"
      sx={{
        ...(small ? textStyle.badgeSmall : textStyle.badge),
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        flexShrink: 0,
        minWidth: height,
        height,
        px: small ? 0.375 : 0.5,
        borderRadius: `${radius.pill}px`,
        ...colors,
      }}
    >
      {count}
    </Box>
  )
}

/** A small orange count in the corner of an icon button, e.g. the left menu's Chat. */
export const CornerBadge = ({ count }: { count: number }) => (
  <Box component="span" aria-hidden sx={{ position: 'absolute', top: -4, right: -4, display: 'flex' }}>
    <CountBadge count={count} warning small />
  </Box>
)
