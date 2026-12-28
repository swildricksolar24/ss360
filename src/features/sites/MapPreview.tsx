import PlaceIcon from '@mui/icons-material/Place'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { radius, size } from '../../theme'

/**
 * Where the property will show on a map. The prototype has no map service, so it is a blank map with a
 * pin and the address; the real portal would draw the map here.
 */
export function MapPreview({
  address,
  height = size.mapPreviewHeight,
}: {
  address: string
  height?: number
}) {
  return (
    <Box
      role="img"
      aria-label={address ? `Map preview: ${address}` : 'Map preview, waiting for the address'}
      sx={(theme) => ({
        height,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 0.5,
        px: 2,
        textAlign: 'center',
        border: 1,
        borderColor: 'divider',
        borderRadius: `${radius.card}px`,
        bgcolor: 'background.default',
        // A faint grid of streets.
        backgroundImage: `linear-gradient(${theme.palette.divider} 1px, transparent 1px), linear-gradient(90deg, ${theme.palette.divider} 1px, transparent 1px)`,
        backgroundSize: `${theme.spacing(4)} ${theme.spacing(4)}`,
        color: 'text.secondary',
      })}
    >
      <PlaceIcon color={address ? 'primary' : 'inherit'} fontSize="large" />
      <Typography variant="body2" color={address ? 'textPrimary' : 'textSecondary'}>
        {address || 'Enter the address to place the property on the map.'}
      </Typography>
    </Box>
  )
}
