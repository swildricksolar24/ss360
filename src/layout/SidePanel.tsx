import ExpandLess from '@mui/icons-material/ExpandLess'
import ExpandMore from '@mui/icons-material/ExpandMore'
import KeyboardDoubleArrowLeft from '@mui/icons-material/KeyboardDoubleArrowLeft'
import KeyboardDoubleArrowRight from '@mui/icons-material/KeyboardDoubleArrowRight'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import type { Theme } from '@mui/material/styles'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { layout, motion, radius, size, textStyle } from '../theme'
import { navIconButtonSx } from './navItemSx'
import { useSidePanelSlot } from './sidePanelSlot'

export interface SidePanelProps {
  title: string
  open: boolean
  onToggle: () => void
  /** A small button beside the fold button, about everything in the panel. */
  action?: ReactNode
  /** What a folded panel still offers, as icon buttons. */
  rail?: ReactNode
  /** Always in view at the bottom of an open panel. */
  footer?: ReactNode
  children: ReactNode
}

/**
 * A page's right side panel, the mirror of the side menus on the left: as tall as the window, in place
 * while the page scrolls, and folded to a narrow strip by its button. Phones and small tablets have no
 * room beside the page, so there it's a card in the page that opens and closes.
 */
export function SidePanel({ title, open, onToggle, action, rail, footer, children }: SidePanelProps) {
  const slot = useSidePanelSlot()
  const smallScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'), { noSsr: true })
  const inPage = smallScreen || slot === undefined
  const toggleLabel = `${open ? 'Minimize' : 'Expand'} ${title}`
  const Icon = inPage
    ? open
      ? ExpandLess
      : ExpandMore
    : open
      ? KeyboardDoubleArrowRight
      : KeyboardDoubleArrowLeft

  const panel = (
    <Box
      component="aside"
      aria-label={title}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'st.panel',
        border: 1,
        borderColor: 'divider',
        ...(inPage
          ? { borderRadius: `${radius.card}px` }
          : {
              width: open ? layout.buildPanelWidth : layout.sideNavCollapsedWidth,
              height: '100%',
              overflow: 'hidden',
              borderTop: 0,
              borderRadius: `0 0 ${radius.card}px ${radius.card}px`,
              transition: `width ${motion.menu}ms ease`,
              '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            }),
      }}
    >
      <Box
        sx={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: open || inPage ? 'space-between' : 'center',
          minHeight: size.menuIcon,
          gap: 0.5,
          px: 1.5,
          py: 1,
          borderBottom: open ? 1 : 0,
          borderColor: 'divider',
        }}
      >
        {(open || inPage) && (
          <Typography component="h2" sx={{ ...textStyle.label, flex: 1 }}>
            {title}
          </Typography>
        )}
        {(open || inPage) && action}
        <Tooltip title={toggleLabel} placement="left">
          <IconButton aria-label={toggleLabel} aria-expanded={open} onClick={onToggle} sx={navIconButtonSx}>
            <Icon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
      {open ? (
        <>
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: inPage ? 'visible' : 'auto',
              scrollbarWidth: 'thin',
              p: 1.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
            }}
          >
            {children}
          </Box>
          {footer && <Box sx={{ flexShrink: 0, p: 1.5, borderTop: 1, borderColor: 'divider' }}>{footer}</Box>}
        </>
      ) : (
        !inPage && (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>{rail}</Box>
        )
      )}
    </Box>
  )
  if (inPage) return panel
  return slot && createPortal(panel, slot)
}
