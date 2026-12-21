import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import { color, layout } from '../theme'

/** Dark Brand Slate bar with the Solar Topps wordmark and product name. */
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
        bgcolor: color.brandSlate[1000],
        color: color.solid.white,
        flexShrink: 0,
      }}
    >
      {/* Phase 1 swaps this text for the ST "Solar Topps Logo" (white) asset. */}
      <Typography component="span" sx={{ fontWeight: 700, letterSpacing: 1, fontSize: 18 }}>
        <Box component="span" sx={{ color: color.brandOrange[1000] }}>
          SOLAR
        </Box>
        TOPPS
      </Typography>
      <Divider orientation="vertical" flexItem sx={{ borderColor: color.onDark.divider, my: 2 }} />
      <Typography variant="subtitle1" component="span">
        Solar Suite 360
      </Typography>
    </Box>
  )
}
