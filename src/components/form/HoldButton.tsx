import Box from '@mui/material/Box'
import Button, { type ButtonProps } from '@mui/material/Button'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { motion } from '../../theme/tokens'

export interface HoldButtonProps extends Omit<ButtonProps, 'onClick'> {
  /** Runs once the button has been held down for the whole time. */
  onConfirm: () => void
  /** How long to hold, in ms. */
  holdMs?: number
}

/**
 * A button that acts only when held down: a bar fills across it, and letting go before it is full
 * cancels. With the keyboard, hold Space or Enter. A hard confirmation for what can't be undone.
 * Say "Press and hold" in text beside it, and point aria-describedby at that text.
 */
export function HoldButton({
  onConfirm,
  holdMs = motion.hold,
  disabled,
  loading,
  children,
  sx,
  ...rest
}: HoldButtonProps) {
  const [progress, setProgress] = useState(0)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  const stop = () => {
    if (timer.current) clearInterval(timer.current)
    timer.current = null
    setProgress(0)
  }

  const begin = () => {
    if (disabled || loading || timer.current) return
    const start = Date.now()
    timer.current = setInterval(() => {
      const done = Math.min(1, (Date.now() - start) / holdMs)
      setProgress(done)
      if (done === 1) {
        stop()
        onConfirm()
      }
    }, 30)
  }

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current)
    },
    [],
  )

  const keyDown = (event: KeyboardEvent) => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (!event.repeat) begin()
  }
  const keyUp = (event: KeyboardEvent) => {
    if (event.key === ' ' || event.key === 'Enter') stop()
  }
  const pointerDown = (event: PointerEvent) => {
    if (event.button === 0) begin()
  }

  return (
    <Button
      {...rest}
      disabled={disabled}
      loading={loading}
      onPointerDown={pointerDown}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={keyDown}
      onKeyUp={keyUp}
      onBlur={stop}
      // A long press on a touch screen would otherwise open the browser's menu.
      onContextMenu={(event) => event.preventDefault()}
      sx={[
        { position: 'relative', overflow: 'hidden', touchAction: 'none', userSelect: 'none' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          bgcolor: 'error.dark',
          transformOrigin: 'left',
          transform: `scaleX(${progress})`,
        }}
      />
      <Box component="span" sx={{ position: 'relative' }}>
        {children}
      </Box>
    </Button>
  )
}
