import DragIndicator from '@mui/icons-material/DragIndicator'
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown'
import Logout from '@mui/icons-material/Logout'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Divider from '@mui/material/Divider'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { useNavigate } from 'react-router'
import { layout, radius } from '../../theme'
import { sampleAccounts, type SignInState } from './sampleAccounts'

interface Position {
  x: number
  y: number
}

const storageKey = 'ss360.helperPanel.position'
const margin = 8
const keyStep = 16
/** Starts bottom-left, just right of the sidebar so it never covers nav items. clamp() fits it on screen. */
const defaultPosition = (): Position => ({ x: layout.sideNavWidth + 16, y: window.innerHeight - 72 })

function loadPosition(): Position {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Position | null
    if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) return saved
  } catch {
    // Ignore a corrupt saved value and fall back to the default.
  }
  return defaultPosition()
}

/**
 * Prototype helper: a small floating pill, shown on every page. "Sign in as" opens the made-up
 * sample accounts; one click signs in. Drag it by the grip (or focus the grip and use the arrow
 * keys); its position is saved in the browser. Remove when real sign-in is connected.
 */
export function HelperPanel() {
  const navigate = useNavigate()
  const panelRef = useRef<HTMLDivElement>(null)
  const dragOffset = useRef<Position | null>(null)
  const [position, setPosition] = useState<Position>(loadPosition)
  const [dragging, setDragging] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)

  /** Keeps the whole pill inside the window. */
  const clamp = useCallback((p: Position): Position => {
    const width = panelRef.current?.offsetWidth ?? 0
    const height = panelRef.current?.offsetHeight ?? 0
    const maxX = Math.max(margin, window.innerWidth - width - margin)
    const maxY = Math.max(margin, window.innerHeight - height - margin)
    return { x: Math.min(Math.max(p.x, margin), maxX), y: Math.min(Math.max(p.y, margin), maxY) }
  }, [])

  // Pull the pill back on screen if the window shrinks (or a saved spot no longer fits).
  useLayoutEffect(() => {
    const fit = () => setPosition((p) => clamp(p))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [clamp])

  useEffect(() => {
    if (!dragging) localStorage.setItem(storageKey, JSON.stringify(position))
  }, [position, dragging])

  function startDrag(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragOffset.current = { x: e.clientX - position.x, y: e.clientY - position.y }
    setDragging(true)
  }

  function moveDrag(e: PointerEvent<HTMLDivElement>) {
    if (!dragOffset.current) return
    setPosition(clamp({ x: e.clientX - dragOffset.current.x, y: e.clientY - dragOffset.current.y }))
  }

  function endDrag(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    dragOffset.current = null
    setDragging(false)
  }

  function moveWithKeys(e: KeyboardEvent<HTMLDivElement>) {
    const delta: Record<string, Position> = {
      ArrowLeft: { x: -keyStep, y: 0 },
      ArrowRight: { x: keyStep, y: 0 },
      ArrowUp: { x: 0, y: -keyStep },
      ArrowDown: { x: 0, y: keyStep },
    }
    const d = delta[e.key]
    if (!d) return
    e.preventDefault()
    setPosition((p) => clamp({ x: p.x + d.x, y: p.y + d.y }))
  }

  function go(path: string, state?: SignInState) {
    setMenuAnchor(null)
    navigate(path, { state })
  }

  return (
    <Paper
      ref={panelRef}
      component="aside"
      aria-label="Prototype helper"
      elevation={6}
      // Inline, so dragging doesn't generate a new CSS class on every pointer move.
      style={{ left: position.x, top: position.y }}
      sx={{
        position: 'fixed',
        zIndex: (t) => t.zIndex.speedDial,
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        border: 1,
        borderColor: 'divider',
        borderRadius: `${radius.pill}px`,
        userSelect: dragging ? 'none' : undefined,
      }}
    >
      <Tooltip title="Drag to move" placement="top" describeChild disableHoverListener={dragging}>
        <Box
          role="button"
          tabIndex={0}
          aria-label="Move helper (drag, or use the arrow keys)"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={moveWithKeys}
          sx={{
            display: 'flex',
            alignItems: 'center',
            alignSelf: 'stretch',
            pl: 2.25,
            pr: 0.75,
            color: 'text.secondary',
            cursor: dragging ? 'grabbing' : 'grab',
            touchAction: 'none',
            '&:hover': { bgcolor: 'action.hover' },
            '&:focus-visible': { outline: 2, outlineColor: 'primary.main', outlineOffset: -2 },
          }}
        >
          <DragIndicator sx={{ fontSize: 20 }} />
        </Box>
      </Tooltip>

      <Tooltip
        title="Prototype helper: sign in as a sample account, no password needed"
        placement="top"
        describeChild
      >
        <ButtonBase
          id="helper-sign-in-button"
          aria-haspopup="menu"
          aria-controls={menuAnchor ? 'helper-sign-in-menu' : undefined}
          aria-expanded={menuAnchor ? 'true' : undefined}
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          sx={{
            gap: 0.25,
            pl: 2.25,
            pr: 3,
            py: 1.5,
            color: 'secondary.main',
            '&:hover': { bgcolor: 'action.hover' },
            '&:focus-visible': { outline: 2, outlineColor: 'primary.main', outlineOffset: -2 },
          }}
        >
          <Typography variant="subtitle2" component="span">
            Sign in as
          </Typography>
          <KeyboardArrowDown sx={{ fontSize: 18 }} />
        </ButtonBase>
      </Tooltip>

      <Menu
        id="helper-sign-in-menu"
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        slotProps={{
          list: {
            'aria-labelledby': 'helper-sign-in-button',
            dense: true,
            // Triple MUI's dense spacing: list 8px→24px, items 4px/16px→12px/48px.
            sx: { py: 3, '& .MuiMenuItem-root': { py: 1.5, px: 6 } },
          },
        }}
      >
        {sampleAccounts.map((a) => (
          <MenuItem
            key={a.email}
            onClick={() => go('/dashboard', { email: a.email, name: a.name, role: a.role })}
          >
            <ListItemText primary={`${a.name} · ${a.role}`} secondary={a.email} />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => go('/login')}>
          <ListItemIcon>
            <Logout fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Back to login" />
        </MenuItem>
      </Menu>
    </Paper>
  )
}
