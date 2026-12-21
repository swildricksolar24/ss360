import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import IconButton, { type IconButtonProps } from '@mui/material/IconButton'
import { useColorScheme } from '@mui/material/styles'
import Tooltip from '@mui/material/Tooltip'
import { useResolvedMode } from './useResolvedMode'

/** Switches between light and dark mode. MUI saves the choice in localStorage. */
export function ColorModeToggle({ sx, color = 'inherit' }: Pick<IconButtonProps, 'sx' | 'color'>) {
  const { setMode } = useColorScheme()
  const current = useResolvedMode()
  const next = current === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} mode`

  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} color={color} onClick={() => setMode(next)} sx={sx}>
        {current === 'dark' ? <LightModeOutlined /> : <DarkModeOutlined />}
      </IconButton>
    </Tooltip>
  )
}
