import CloseIcon from '@mui/icons-material/Close'
import CloseFullscreen from '@mui/icons-material/CloseFullscreen'
import DragIndicator from '@mui/icons-material/DragIndicator'
import OpenInFull from '@mui/icons-material/OpenInFull'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Portal from '@mui/material/Portal'
import { useId, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { layout, shadow } from '../../theme'
import { ChatPanel, type ConversationProps } from './ChatPanel'
import type { ChatPlace } from './place'

export interface ChatWindowProps extends ConversationProps {
  place: ChatPlace
  onPlace: (place: ChatPlace) => void
  onClose: () => void
  /** Fills the screen instead of floating over the page. */
  phone?: boolean
}

const tallHeight = `calc(100vh - ${layout.topBarHeight + 2 * layout.chatBottom}px)`
const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max))

/** The chat with the Solar Topps team. It floats over the page, which can still be used. */
export function ChatWindow({ place, onPlace, onClose, phone = false, ...room }: ChatWindowProps) {
  const titleId = useId()
  const frame = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; right: number; bottom: number }>(null)

  /** Moves the window, as far as the screen and the top bar let it. */
  function moveTo(right: number, bottom: number) {
    if (!frame.current) return
    const { width, height } = frame.current.getBoundingClientRect()
    onPlace({
      ...place,
      right: clamp(right, window.innerWidth - width),
      bottom: clamp(bottom, window.innerHeight - layout.topBarHeight - height),
    })
  }
  function moveBy(event: KeyboardEvent) {
    const step = { ArrowLeft: [20, 0], ArrowRight: [-20, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] }[
      event.key
    ]
    if (!step) return
    event.preventDefault()
    moveTo(place.right + step[0], place.bottom + step[1])
  }
  const dragHandlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const other = (event.target as HTMLElement).closest('button, input')
      if (event.button !== 0 || (other && !other.hasAttribute('data-grip'))) return
      event.currentTarget.setPointerCapture?.(event.pointerId)
      drag.current = { x: event.clientX, y: event.clientY, right: place.right, bottom: place.bottom }
    },
    onPointerMove: ({ clientX, clientY }: PointerEvent) => {
      const from = drag.current
      if (from) moveTo(from.right + from.x - clientX, from.bottom + from.y - clientY)
    },
    onPointerUp: () => (drag.current = null),
    onPointerCancel: () => (drag.current = null),
  }

  const button = (label: string, icon: ReactNode, onClick: () => void) => (
    <IconButton aria-label={label} title={label} onClick={onClick}>
      {icon}
    </IconButton>
  )

  const content = (
    <ChatPanel
      {...room}
      titleId={titleId}
      phone={phone}
      onNavigate={() => phone && onClose()}
      dragHandlers={phone ? undefined : dragHandlers}
      handle={
        !phone && (
          <IconButton
            data-grip=""
            aria-label="Move the chat with the arrow keys"
            title="Drag to move"
            onKeyDown={moveBy}
            disableRipple
            sx={{ cursor: 'inherit', px: 0.25 }}
          >
            <DragIndicator fontSize="small" />
          </IconButton>
        )
      }
      sizeButton={
        !phone &&
        (place.tall
          ? button('Shrink', <CloseFullscreen fontSize="small" />, () => onPlace({ ...place, tall: false }))
          : button('Expand', <OpenInFull fontSize="small" />, () => onPlace({ ...place, tall: true })))
      }
      closeButton={button('Close', <CloseIcon fontSize="small" />, onClose)}
    />
  )

  if (phone)
    return (
      <Dialog open fullScreen disableRestoreFocus onClose={onClose} aria-labelledby={titleId}>
        {content}
      </Dialog>
    )
  const height = place.tall ? tallHeight : `min(${layout.chatHeight}px, ${tallHeight})`
  return (
    <Portal>
      <Paper
        ref={frame}
        role="dialog"
        aria-labelledby={titleId}
        elevation={0}
        onKeyDown={(event) => {
          // Not from a menu or window of the chat's own: those close by themselves.
          if (event.key === 'Escape' && frame.current?.contains(event.target as Node)) onClose()
        }}
        sx={{
          position: 'fixed',
          // Over the page, under its panels and windows.
          zIndex: (theme) => theme.zIndex.drawer - 1,
          // Stays on screen when the browser window gets smaller.
          right: `clamp(0px, ${place.right}px, calc(100vw - ${layout.chatWidth}px))`,
          bottom: `clamp(0px, ${place.bottom}px, calc(100vh - ${layout.topBarHeight}px - ${height}))`,
          width: layout.chatWidth,
          height,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          border: 1,
          borderColor: 'st.line',
          boxShadow: shadow.floating,
          displayPrint: 'none',
        }}
      >
        {content}
      </Paper>
    </Portal>
  )
}
