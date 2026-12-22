import KeyboardDoubleArrowLeft from '@mui/icons-material/KeyboardDoubleArrowLeft'
import KeyboardDoubleArrowRight from '@mui/icons-material/KeyboardDoubleArrowRight'
import Box from '@mui/material/Box'
import type { Theme } from '@mui/material/styles'
import Tooltip from '@mui/material/Tooltip'
import useMediaQuery from '@mui/material/useMediaQuery'
import { NavLink } from 'react-router'
import { sections } from '../app/navigation'
import { Logo } from '../components/Logo'
import { layout, motion, radius, size, textStyle } from '../theme'
import { useMenuMinimized } from './useMenuMinimized'

/**
 * Round 12 left menu: the logo at the top, then icon-and-label items. The current section is
 * tinted green. The button at the bottom minimizes it to icons; on phones and small tablets it
 * is always icons, so the button is hidden there.
 */
export function SideNav() {
  const [minimized, toggleMinimized] = useMenuMinimized()
  const smallScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))

  /** A style for the open menu, and one for icons only. */
  const byWidth = <T,>(open: T, icons: T) => ({ xs: icons, md: minimized ? icons : open })
  /** Names the icons on hover and focus, while their labels are hidden. */
  const tip = (label: string) => (minimized || smallScreen ? label : '')

  const itemSx = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: byWidth('flex-start', 'center'),
    gap: 1.25,
    flexShrink: 0,
    minHeight: size.control,
    px: 1.25,
    borderRadius: `${radius.card}px`,
    ...textStyle.button,
    fontSize: 15,
    color: 'st.soft',
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    '& svg': { color: 'st.muted' },
    '&:hover': { bgcolor: 'st.selected' },
    '&.active': { bgcolor: 'st.selected', color: 'text.primary', fontWeight: 600 },
    '&.active svg': { color: 'secondary.main' },
    '&:focus-visible': {
      outline: 3,
      outlineStyle: 'solid',
      outlineColor: 'st.focus',
      outlineOffset: 2,
    },
  }
  const labelSx = { display: byWidth('inline', 'none') }

  const toggleLabel = minimized ? 'Expand menu' : 'Minimize menu'
  const ToggleIcon = minimized ? KeyboardDoubleArrowRight : KeyboardDoubleArrowLeft

  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        width: byWidth(layout.sideNavWidth, layout.sideNavCollapsedWidth),
        transition: `width ${motion.menu}ms ease`,
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        flexShrink: 0,
        height: '100%',
        overflow: 'hidden',
        p: 1.5,
        bgcolor: 'st.rail',
        borderRight: 1,
        borderColor: 'divider',
        display: 'flex',
        displayPrint: 'none',
        flexDirection: 'column',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: byWidth('flex-start', 'center'),
          flexShrink: 0,
          height: 52,
          px: byWidth(1, 0),
        }}
      >
        <Box sx={{ display: byWidth('block', 'none') }}>
          <Logo />
        </Box>
        <Box sx={{ display: byWidth('none', 'block') }}>
          <Logo showName={false} />
        </Box>
      </Box>

      {/* Only the sections scroll on a short screen. The padding leaves room for focus rings. */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowX: 'hidden',
          overflowY: 'auto',
          // A scrollbar would push the icons off-center. They still scroll by wheel, touch and keyboard.
          scrollbarWidth: byWidth('thin', 'none'),
          mx: -1.5,
          px: 1.5,
          py: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.25,
        }}
      >
        {sections.map(({ id, label, path, icon: Icon }) => (
          <Tooltip key={id} title={tip(label)} placement="right">
            <Box component={NavLink} to={path} aria-label={label} sx={itemSx}>
              <Icon fontSize="small" />
              <Box component="span" sx={labelSx}>
                {label}
              </Box>
            </Box>
          </Tooltip>
        ))}
      </Box>

      <Box
        sx={{
          display: { xs: 'none', md: 'block' },
          flexShrink: 0,
          pt: 1,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Tooltip title={tip(toggleLabel)} placement="right">
          <Box
            component="button"
            type="button"
            aria-label={toggleLabel}
            onClick={toggleMinimized}
            sx={{ ...itemSx, width: '100%', border: 0, bgcolor: 'transparent', cursor: 'pointer' }}
          >
            <ToggleIcon fontSize="small" />
            <Box component="span" sx={labelSx}>
              {toggleLabel}
            </Box>
          </Box>
        </Tooltip>
      </Box>
    </Box>
  )
}
