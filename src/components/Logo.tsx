import Box from '@mui/material/Box'
import { useResolvedMode } from '../app/useResolvedMode'
import colorLogo from '../assets/ss360-logo.svg'
import whiteLogo from '../assets/ss360-logo-white.svg'

export interface LogoProps {
  /**
   * "color" for light backgrounds, "white" for dark ones (e.g. the top bar).
   * "auto" (default) follows light/dark mode.
   */
  variant?: 'auto' | 'color' | 'white'
  /** Rendered height in px; width follows the logo's proportions. */
  height?: number
}

/**
 * The Solar Suite 360 logo: the orange "SOLAR" wordmark with "SUITE 360" beneath.
 * Source: the live portal's login page (solar-logo.svg). The white variant swaps the dark
 * "SUITE 360" text to white for dark backgrounds.
 */
export function Logo({ variant = 'auto', height = 40 }: LogoProps) {
  const mode = useResolvedMode()
  const white = variant === 'white' || (variant === 'auto' && mode === 'dark')
  return (
    <Box
      component="img"
      src={white ? whiteLogo : colorLogo}
      alt="Solar Suite 360"
      sx={{ height, width: 'auto', display: 'block' }}
    />
  )
}
