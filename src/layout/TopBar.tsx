import Box from '@mui/material/Box'
import { ColorModeToggle } from '../app/ColorModeToggle'
import { Logo } from '../components/Logo'
import { color, layout } from '../theme'

/** Brand green bar with the Solar Suite 360 logo. */
export function TopBar() {
  return (
    <Box
      component="header"
      sx={{
        height: layout.topBarHeight,
        px: 3,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        bgcolor: color.brand.green,
        color: 'primary.contrastText',
        flexShrink: 0,
      }}
    >
      <Logo variant="white" height={40} />
      <ColorModeToggle sx={{ ml: 'auto' }} />
    </Box>
  )
}
