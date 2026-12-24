import HeadsetMicOutlined from '@mui/icons-material/HeadsetMicOutlined'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import Box from '@mui/material/Box'
import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from 'react'
import { NavLink } from 'react-router'
import { Logo } from '../components/Logo'
import { useRole } from '../features/auth/signedInUser'
import { layout, motion, shadow } from '../theme'
import { MainSections } from './MainSections'
import { MenuSearch } from './MenuSearch'
import { MenuToggle } from './MenuToggle'
import { MenuTool } from './MenuTool'

export interface SideNavProps {
  /** Icons only. */
  folded: boolean
  onToggle: () => void
  /** While folded, the menu opens over the page when the pointer or keyboard is on it. */
  opensOnHover?: boolean
  /** The signed-in person, who opens their own menu. */
  profile: (folded: boolean) => ReactNode
  /** The chat button, for those who chat in a window. */
  chat?: ReactNode
  onSupport: (button: HTMLElement) => void
}

/** Passing over the menu on the way somewhere else shouldn't open it. */
const hoverDelay = 150

/**
 * The left menu: search, chat and support at the top, the logo, who is signed in, then the sections in
 * groups. Settings and the button that shrinks it to icons stay at the bottom. The current section
 * is tinted green. Below 900px <PhoneMenu> takes its place.
 */
export function SideNav({ folded, onToggle, opensOnHover = false, profile, chat, onSupport }: SideNavProps) {
  const role = useRole()
  const [peek, setPeek] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const peeking = folded && opensOnHover && peek
  const icons = folded && !peeking

  const hover = {
    onMouseEnter: () => {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setPeek(true), hoverDelay)
    },
    onMouseLeave: () => {
      window.clearTimeout(timer.current)
      setPeek(false)
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      // Only for the keyboard: a click would move what is being clicked.
      if (event.target.matches(':focus-visible')) setPeek(true)
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setPeek(false)
    },
  }
  const toolsSx = {
    display: 'flex',
    flexDirection: icons ? 'column' : 'row',
    alignItems: 'center',
    flexShrink: 0,
  } as const
  const slide = {
    transition: `width ${motion.menu}ms ease`,
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  }

  return (
    // Keeps the menu's place while it lies open over the page.
    <Box
      sx={{
        ...slide,
        position: 'relative',
        flexShrink: 0,
        width: folded ? layout.sideNavCollapsedWidth : layout.sideNavWidth,
        height: '100%',
        displayPrint: 'none',
      }}
    >
      <Box
        component="nav"
        aria-label="Main"
        {...(opensOnHover && hover)}
        sx={{
          ...slide,
          position: 'absolute',
          insetBlock: 0,
          left: 0,
          width: peeking ? layout.sideNavWidth : '100%',
          ...(peeking && { boxShadow: shadow.floating }),
          zIndex: 'appBar',
          overflow: 'hidden',
          px: 1.5,
          pb: 1,
          bgcolor: 'st.rail',
          borderRight: 1,
          borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {icons && <Box sx={{ pt: 1, display: 'flex', justifyContent: 'center' }}>{profile(true)}</Box>}
        <Box
          role="group"
          aria-label="Shortcuts"
          sx={{
            ...toolsSx,
            ...(!icons && { height: layout.topBarHeight, boxSizing: 'border-box' }),
            mx: -1.5,
            px: 1.5,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <MenuSearch folded={icons} />
          {chat}
          <MenuTool
            label="Support"
            aria-haspopup="dialog"
            onClick={(event) => onSupport(event.currentTarget)}
          >
            <HeadsetMicOutlined fontSize="small" />
          </MenuTool>
        </Box>
        {!icons && (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0, height: 56, px: 0.5 }}>
              <Logo />
            </Box>
            {profile(false)}
          </>
        )}

        {/* Only the sections scroll on a short screen. The padding leaves room for focus rings. */}
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            overflowX: 'hidden',
            overflowY: 'auto',
            // A scrollbar would push the icons off-center. They still scroll by wheel, touch and keyboard.
            scrollbarWidth: icons ? 'none' : 'thin',
            mx: -1.5,
            px: 1.5,
            py: 1,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <MainSections folded={icons} />
        </Box>

        <Box sx={{ ...toolsSx, mx: -1.5, px: 1.5, pt: 1, borderTop: 1, borderColor: 'divider' }}>
          {/* As on live, a DRM has no Settings. */}
          {role !== 'DRM' && (
            <MenuTool label="Settings" component={NavLink} to="/settings">
              <SettingsOutlined fontSize="small" />
            </MenuTool>
          )}
          <MenuToggle name="menu" folded={folded} shortcut="[" onToggle={onToggle} />
        </Box>
      </Box>
    </Box>
  )
}
