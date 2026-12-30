import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { layout, radius, size } from '../../theme'

/** Stands in for the design's picture: every panel, one block for each array. */
export function DesignDrawing({ arrays, large = false }: { arrays: number[]; large?: boolean }) {
  const empty = arrays.length === 0
  return (
    <Box
      role={empty ? undefined : 'img'}
      aria-label={
        empty
          ? undefined
          : `Panel layout: ${arrays.map((qty, i) => `array ${i + 1}, ${qty} panels`).join('; ')}`
      }
      sx={{
        flex: 1,
        minHeight: layout.chatPictureHeight,
        p: 2,
        overflowX: 'auto',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2.5,
        bgcolor: 'st.selected',
        borderRadius: `${radius.control}px`,
      }}
    >
      {empty && <Typography color="textSecondary">No panels to show.</Typography>}
      {arrays.map((qty, i) => (
        <Box
          key={i}
          sx={{
            display: 'grid',
            gap: 0.25,
            // Up to three rows deep, as on a roof.
            gridTemplateColumns: `repeat(${Math.ceil(qty / Math.min(3, Math.ceil(qty / 4)))}, ${large ? size.solarPanelLarge : size.solarPanel}px)`,
          }}
        >
          {Array.from({ length: qty }, (_, panel) => (
            <Box key={panel} sx={{ aspectRatio: '3 / 5', bgcolor: 'secondary.main' }} />
          ))}
        </Box>
      ))}
    </Box>
  )
}
