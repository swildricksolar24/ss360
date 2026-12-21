import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import IconButton from '@mui/material/IconButton'
import { useColorScheme } from '@mui/material/styles'
import Tooltip from '@mui/material/Tooltip'
import { headerButtonSx } from './headerButton'
import { useResolvedMode } from './useResolvedMode'

/** Switches between light and dark mode. MUI saves the choice in localStorage. */
export function ColorModeToggle() {
  const { setMode } = useColorScheme()
  const current = useResolvedMode()
  const next = current === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} mode`

  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={() => setMode(next)} sx={headerButtonSx}>
        {current === 'dark' ? <LightModeOutlined /> : <DarkModeOutlined />}
      </IconButton>
    </Tooltip>
  )
}
