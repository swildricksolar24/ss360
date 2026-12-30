import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { layout, radius, size } from '../../theme'
import { arrayColumns, panelWidth, type Design } from './designPicture'
import { PinMap } from './PinMap'

/**
 * The design's picture: the uploaded one, or else a drawing of every panel, one block for each array.
 * Before there are any panels, the place that was set on the map.
 */
export function DesignDrawing({ design, large = false }: { design: Design; large?: boolean }) {
  const { arrays, image, location } = design
  if (image)
    return (
      <Box
        component="img"
        src={image}
        alt="Uploaded design"
        sx={{
          flex: 1,
          minWidth: 0,
          width: '100%',
          height: large ? undefined : layout.chatPictureHeight,
          objectFit: 'contain',
          bgcolor: 'st.selected',
          borderRadius: `${radius.control}px`,
        }}
      />
    )
  if (!arrays.length && location) return <PinMap location={location} />
  const empty = arrays.length === 0
  return (
    <Box
      role={empty ? undefined : 'img'}
      aria-label={
        empty
          ? undefined
          : `Panel layout: ${arrays.map((a, i) => `array ${i + 1}, ${a.qty} panels${a.landscape ? ', landscape' : ''}`).join('; ')}`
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
      {arrays.map((array, i) => (
        <Box
          key={i}
          sx={{
            display: 'grid',
            gap: 0.25,
            gridTemplateColumns: `repeat(${arrayColumns(array.qty)}, ${panelWidth(array, large ? size.solarPanelLarge : size.solarPanel)}px)`,
          }}
        >
          {Array.from({ length: array.qty }, (_, panel) => (
            <Box
              key={panel}
              sx={{ aspectRatio: array.landscape ? '5 / 3' : '3 / 5', bgcolor: 'secondary.main' }}
            />
          ))}
        </Box>
      ))}
    </Box>
  )
}
