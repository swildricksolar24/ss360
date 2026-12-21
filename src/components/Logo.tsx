import Box from '@mui/material/Box'
import mark from '../assets/ss360-mark.svg'
import { color, headingFontFamily, radius } from '../theme'

export interface LogoProps {
  /** Size of the green tile in px. The name scales with it. Default 34, as in the side menu. */
  size?: number
  /** Show "Solar Suite 360" beside the tile. Turn off where only the tile fits. */
  showName?: boolean
}

/**
 * The Solar Suite 360 logo from Round 12, option A: the sun mark on a Solar Topps green tile,
 * with "Solar Suite 360" beside it. The tile stays green in both modes; the name follows the
 * mode's text color, and "360" is orange.
 */
export function Logo({ size = 34, showName = true }: LogoProps) {
  return (
    <Box
      role="img"
      aria-label="Solar Suite 360"
      sx={{ display: 'flex', alignItems: 'center', gap: `${(size * 10) / 34}px`, minWidth: 0 }}
    >
      <Box
        sx={(theme) => ({
          width: size,
          height: size,
          flex: 'none',
          display: 'grid',
          placeItems: 'center',
          borderRadius: `${(radius.card * size) / 34}px`,
          bgcolor: color.brand.green,
          ...theme.applyStyles('dark', { boxShadow: `inset 0 0 0 1px ${theme.vars!.palette.divider}` }),
        })}
      >
        <Box
          component="img"
          src={mark}
          alt=""
          sx={{ height: (size * 20) / 34, width: 'auto', display: 'block' }}
        />
      </Box>
      {showName && (
        <Box
          component="span"
          aria-hidden="true"
          sx={{
            fontFamily: headingFontFamily,
            fontWeight: 700,
            fontSize: size / 2,
            lineHeight: 1,
            letterSpacing: '-0.02em',
            color: 'text.primary',
            whiteSpace: 'nowrap',
          }}
        >
          Solar Suite{' '}
          <Box component="span" sx={{ fontWeight: 600, color: 'st.logo360' }}>
            360
          </Box>
        </Box>
      )}
    </Box>
  )
}
