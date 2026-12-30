import PlaceIcon from '@mui/icons-material/Place'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import type { KeyboardEvent, PointerEvent } from 'react'
import type { DesignLocation } from '../../api/types'
import { size } from '../../theme'
import { mapSx } from '../sites/mapSx'

type Point = Pick<DesignLocation, 'x' | 'y'>

export interface PinMapProps {
  location: DesignLocation
  /** Moves the pin. Left out where it's only to see. */
  onMove?: (to: Point) => void
}

const within = (percent: number) => Math.round(Math.min(100, Math.max(0, percent)) * 10) / 10
const steps: Record<string, [x: number, y: number]> = {
  ArrowLeft: [-2, 0],
  ArrowRight: [2, 0],
  ArrowUp: [0, -2],
  ArrowDown: [0, 2],
}
/** The pin's tip is what points at the place. */
const pin = ({ x, y }: Point) => ({
  position: 'absolute',
  left: `${x}%`,
  top: `${y}%`,
  transform: 'translate(-50%, -100%)',
})

/** A stand-in map with a pin on it. The real portal would draw its map here. */
export function PinMap({ location, onMove }: PinMapProps) {
  if (!onMove)
    return (
      <Box
        role="img"
        aria-label={`Map: ${location.address}`}
        sx={[
          mapSx,
          { position: 'relative', overflow: 'hidden', width: '100%', minHeight: size.mapPreviewHeight },
        ]}
      >
        <PlaceIcon color="primary" fontSize="large" sx={pin(location)} />
      </Box>
    )

  function toPointer(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    if (!box.width || !box.height) return
    onMove!({
      x: within(((event.clientX - box.left) / box.width) * 100),
      y: within(((event.clientY - box.top) / box.height) * 100),
    })
  }
  function onKeyDown(event: KeyboardEvent) {
    const step = steps[event.key]
    if (!step) return
    event.preventDefault()
    onMove!({ x: within(location.x + step[0]), y: within(location.y + step[1]) })
  }
  return (
    <Box
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture?.(event.pointerId)
        toPointer(event)
      }}
      onPointerMove={(event) => {
        if (event.buttons === 1) toPointer(event)
      }}
      sx={[
        mapSx,
        {
          position: 'relative',
          overflow: 'hidden',
          height: size.proposalMapHeight,
          cursor: 'crosshair',
          touchAction: 'none',
        },
      ]}
    >
      <IconButton
        aria-label="Pin. Use the arrow keys to move it."
        color="primary"
        onKeyDown={onKeyDown}
        sx={{ ...pin(location), p: 0 }}
      >
        <PlaceIcon fontSize="large" />
      </IconButton>
    </Box>
  )
}
