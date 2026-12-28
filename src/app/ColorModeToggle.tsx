import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import IconButton from '@mui/material/IconButton'
import { useColorScheme, type SxProps, type Theme } from '@mui/material/styles'
import Tooltip, { type TooltipProps } from '@mui/material/Tooltip'
import { headerButtonSx } from './headerButton'
import { useResolvedMode } from './useResolvedMode'

export interface ColorModeToggleProps {
  /** The header's bordered square unless given, e.g. the left menu's icon button. */
  sx?: SxProps<Theme>
  tooltipPlacement?: TooltipProps['placement']
  /** Smaller icon, for the left menu. */
  small?: boolean
}

/** Switches between light and dark mode. MUI saves the choice in localStorage. */
export function ColorModeToggle({
  sx = headerButtonSx,
  tooltipPlacement,
  small = false,
}: ColorModeToggleProps) {
  const fontSize = small ? 'small' : undefined
  const { setMode } = useColorScheme()
  const current = useResolvedMode()
  const next = current === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} mode`

  return (
    <Tooltip title={label} placement={tooltipPlacement}>
      <IconButton aria-label={label} onClick={() => setMode(next)} sx={sx}>
        {current === 'dark' ? (
          <LightModeOutlined fontSize={fontSize} />
        ) : (
          <DarkModeOutlined fontSize={fontSize} />
        )}
      </IconButton>
    </Tooltip>
  )
}
