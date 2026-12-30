import ChatOutlined from '@mui/icons-material/ChatOutlined'
import SearchIcon from '@mui/icons-material/Search'
import HeadsetMicOutlined from '@mui/icons-material/HeadsetMicOutlined'
import KeyboardDoubleArrowLeft from '@mui/icons-material/KeyboardDoubleArrowLeft'
import KeyboardDoubleArrowRight from '@mui/icons-material/KeyboardDoubleArrowRight'
import PushPinOutlined from '@mui/icons-material/PushPinOutlined'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import type { Theme } from '@mui/material/styles'
import Tooltip from '@mui/material/Tooltip'
import useMediaQuery from '@mui/material/useMediaQuery'
import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type ReactNode,
} from 'react'
import { NavLink, useNavigate } from 'react-router'
import { ColorModeToggle } from '../app/ColorModeToggle'
import { menuFor, type Section } from '../app/navigation'
import { CountBadge } from '../components/data'
import { Logo } from '../components/Logo'
import { useSignedInUser } from '../features/auth/signedInUser'
import { unreadText } from '../features/chat/message'
import { useChatWindow } from '../features/chat/useChatWindow'
import { ProfileMenu } from '../features/profile/ProfileMenu'
import { useSupport } from '../features/support/useSupport'
import { layout, motion, radius, shadow, size, textStyle } from '../theme'
import { MenuSearch } from './MenuSearch'
import { navIconButtonSx, navItemSx } from './navItemSx'
import { typing } from './typing'
import { useMenuCounts, type MenuCount } from './useMenuCounts'
import { toggleMainMenu, useMenuFocus } from './useMenuFocus'
import { menuShortcut, toggleMenu, useMenuMode } from './useMenuMode'

export interface SideNavProps {
  /** The open account's own menu, on phones and small tablets, where it goes under Accounts. */
  underAccounts?: ReactNode
  /**
   * The open account's menu is in a column beside this one. Only one of the two is open at a time
   * (useMenuFocus), so the menu-mode setting gives way: this one is folded unless it's the open one.
   */
  sectioned?: boolean
}

/** Hidden on screen but still read out, so a link keeps its name when only its icon shows. */
const hiddenSx = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const

/**
 * The left menu, on House Cue's pattern in Round 12's look. From the top: the logo, the signed-in
 * person's card (which opens the profile menu), Dashboard, Installer Chat and Global Search, then the sections in
 * titled groups with orange counts for work waiting. Along the bottom: Support, Settings, light/dark
 * and the button that folds it to icons ([ does the same). Folded, each icon names itself on hover and focus; with
 * "Expand on hover" picked, it slides open over the page while the pointer is on it. Phones and small
 * tablets always get the icons.
 */
export function SideNav({ underAccounts, sectioned = false }: SideNavProps) {
  const user = useSignedInUser()
  const navigate = useNavigate()
  const menu = menuFor(user.role)
  const counts = useMenuCounts(user.role)
  const mode = useMenuMode()
  const focus = useMenuFocus()
  const smallScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'), { noSsr: true })

  /** Beside an account's menu, this one is folded unless it's the open one. */
  const folded = sectioned ? focus !== 'main' : mode !== 'open'
  const [peek, setPeek] = useState(false)
  const peekTimer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(peekTimer.current), [])
  const canPeek = mode === 'hover' && !smallScreen && folded
  const peeking = canPeek && peek
  /** Only the icons show. */
  const icons = smallScreen || (folded && !peeking)
  const toggle = sectioned ? toggleMainMenu : toggleMenu

  const chatInMenu = menu.top.some((s) => s.id === 'chat')
  const { chatWindow, chatOpen, unreadCount, openChat, toggleChat } = useChatWindow()
  const { openSupport, support } = useSupport({
    onChat: chatInMenu ? () => void navigate('/chat') : openChat,
  })

  // [ folds and opens the menu, as in House Cue.
  useEffect(() => {
    if (smallScreen) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== menuShortcut || event.ctrlKey || event.metaKey || event.altKey) return
      if (typing(event.target)) return
      event.preventDefault()
      toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [smallScreen, toggle])

  const peekEvents = canPeek
    ? {
        // A short wait, so passing over the menu on the way somewhere doesn't open it.
        onMouseEnter: () => {
          window.clearTimeout(peekTimer.current)
          peekTimer.current = window.setTimeout(() => setPeek(true), 150)
        },
        onMouseLeave: () => {
          window.clearTimeout(peekTimer.current)
          setPeek(false)
        },
        onFocus: () => setPeek(true),
        onBlur: (event: FocusEvent<HTMLElement>) => {
          const next = event.relatedTarget as Element | null
          // The profile menu and the search open in a layer of their own, outside the menu.
          if (next && (event.currentTarget.contains(next) || next.closest('.MuiPopover-root'))) return
          setPeek(false)
        },
      }
    : {}

  /** Names an icon on hover and focus while its label is hidden. */
  const tip = (label: string) => (icons ? label : '')
  const width = icons ? layout.sideNavCollapsedWidth : layout.sideNavWidth
  // Opening over the page leaves its column at the icons' width, so the page doesn't move.
  const columnWidth = canPeek ? layout.sideNavCollapsedWidth : width

  const itemSx = {
    ...navItemSx,
    position: 'relative',
    justifyContent: icons ? 'center' : 'flex-start',
    gap: 1.25,
    minHeight: size.menuIcon,
    px: icons ? 0 : 1.25,
  }
  // Folded, the label goes: the row's aria-label already names it.
  const labelSx = icons ? { display: 'none' } : { flex: 1, minWidth: 0 }

  const countId = useId()
  const count = (id: string, c: MenuCount | undefined) =>
    c && c.count > 0 ? (
      <>
        <Box component="span" id={`${countId}-${id}`} sx={hiddenSx}>
          {c.label}
        </Box>
        {icons ? (
          <Box component="span" aria-hidden sx={{ position: 'absolute', top: 2, right: 8, display: 'flex' }}>
            <CountBadge count={c.count} warning small />
          </Box>
        ) : (
          <Box component="span" aria-hidden sx={{ display: 'flex' }}>
            <CountBadge count={c.count} warning />
          </Box>
        )}
      </>
    ) : null

  const item = ({ id, label: pageLabel, menuLabel, path, icon: Icon }: Section) => {
    const label = menuLabel ?? pageLabel
    const below = id === 'accounts' ? underAccounts : undefined
    const c = counts[id]
    return (
      <Fragment key={id}>
        <Tooltip title={tip(label)} placement="right">
          <Box
            component={NavLink}
            to={path}
            aria-label={label}
            aria-describedby={c && c.count > 0 ? `${countId}-${id}` : undefined}
            // With a menu below it, the tint marks the open item there instead.
            aria-current={below ? 'true' : 'page'}
            sx={
              below ? { ...itemSx, '&.active': { ...navItemSx['&.active'], bgcolor: 'transparent' } } : itemSx
            }
          >
            <Icon fontSize="small" />
            <Box component="span" sx={labelSx}>
              {label}
            </Box>
            {count(id, c)}
          </Box>
        </Tooltip>
        {below}
      </Fragment>
    )
  }

  /** A row that opens something over the page (the dealer's chat, Global search) rather than a page. */
  const buttonRow = (
    label: string,
    name: string,
    Icon: typeof SearchIcon,
    props: ComponentProps<'button'>,
    badge?: number,
  ) => (
    <Tooltip title={tip(label)} placement="right">
      <Box
        component="button"
        type="button"
        aria-label={name}
        {...props}
        sx={{
          ...itemSx,
          width: '100%',
          border: 0,
          bgcolor: 'transparent',
          fontFamily: 'inherit',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <Icon fontSize="small" />
        <Box component="span" sx={labelSx}>
          {label}
        </Box>
        {badge ? (
          <Box
            component="span"
            aria-hidden
            sx={icons ? { position: 'absolute', top: 2, right: 8, display: 'flex' } : { display: 'flex' }}
          >
            <CountBadge count={badge} warning small={icons} />
          </Box>
        ) : null}
      </Box>
    </Tooltip>
  )

  const placement = icons ? 'right' : 'top'
  const toggleLabel = sectioned
    ? focus === 'main'
      ? 'Minimize menu'
      : 'Expand menu'
    : mode === 'open'
      ? 'Minimize menu'
      : mode === 'hover'
        ? 'Keep menu open'
        : 'Expand menu'
  const ToggleIcon =
    toggleLabel === 'Minimize menu'
      ? KeyboardDoubleArrowLeft
      : toggleLabel === 'Keep menu open'
        ? PushPinOutlined
        : KeyboardDoubleArrowRight

  return (
    <Box
      {...peekEvents}
      sx={{
        // Opening over the page leaves this column at the icons' width, so the page doesn't move.
        width: columnWidth,
        flexShrink: 0,
        height: '100%',
        position: 'relative',
        zIndex: peeking ? 'drawer' : 'auto',
        transition: `width ${motion.menu}ms ease`,
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        displayPrint: 'none',
      }}
    >
      <Box
        component="nav"
        aria-label="Main"
        sx={{
          position: peeking ? 'absolute' : 'relative',
          top: 0,
          left: 0,
          width: peeking ? layout.sideNavWidth : width,
          height: '100%',
          overflow: 'hidden',
          p: 1.5,
          bgcolor: 'st.rail',
          // A line on every side but the top, with rounded bottom corners, as in House Cue.
          border: 1,
          borderTop: 0,
          borderColor: 'divider',
          borderRadius: `0 0 ${radius.card}px ${radius.card}px`,
          boxShadow: peeking ? shadow.menuPeek : 'none',
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
          transition: `width ${motion.menu}ms ease`,
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: icons ? 'center' : 'flex-start',
            flexShrink: 0,
            height: 52,
            px: icons ? 0 : 1,
          }}
        >
          <Logo showName={!icons} />
        </Box>

        <ProfileMenu user={user} onSupport={openSupport} collapsed={icons} />

        {/* Everything below the card scrolls on a short screen. The padding leaves room for focus rings. */}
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
            pb: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.25,
          }}
        >
          <Box
            role="group"
            aria-label="Main pages"
            sx={{ display: 'flex', flexDirection: 'column', gap: 0.25, pt: 0.5 }}
          >
            {menu.top.map(item)}
            {/* A dealer's chat floats over the page; the office and DRM have a Chat page instead. */}
            {!chatInMenu &&
              buttonRow(
                'Installer Chat',
                `Installer Chat${unreadText(unreadCount)}`,
                ChatOutlined,
                {
                  'aria-haspopup': 'dialog',
                  'aria-expanded': chatOpen,
                  onClick: (event) => toggleChat(event.currentTarget),
                },
                unreadCount,
              )}
            <MenuSearch role={user.role}>
              {(trigger) => buttonRow('Global Search', 'Global Search', SearchIcon, trigger)}
            </MenuSearch>
          </Box>
          {menu.groups.map((group, i) => (
            <Box
              key={group.heading}
              role="group"
              aria-label={group.heading}
              sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}
            >
              {icons ? (
                <Box aria-hidden sx={{ borderTop: 1, borderColor: 'divider', mx: 1, my: 0.75 }} />
              ) : (
                <Box
                  aria-hidden
                  sx={{
                    ...textStyle.menuHeading,
                    color: 'text.secondary',
                    px: 1.25,
                    pt: i > 0 ? 1.5 : 2,
                    pb: 0.5,
                  }}
                >
                  {group.heading}
                </Box>
              )}
              {group.sections.map(item)}
            </Box>
          ))}
        </Box>

        <Box
          sx={{
            flexShrink: 0,
            display: 'flex',
            flexDirection: icons ? 'column' : 'row',
            alignItems: 'center',
            gap: 0.5,
            mx: -1.5,
            px: 1.5,
            pt: 1,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Tooltip title="Support" placement={placement}>
            <IconButton
              aria-label="Support"
              aria-haspopup="dialog"
              onClick={(event) => openSupport(event.currentTarget)}
              sx={navIconButtonSx}
            >
              <HeadsetMicOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          {/* As on live, a DRM has no Settings. */}
          {user.role !== 'DRM' && (
            <Tooltip title="Settings" placement={placement}>
              <IconButton component={NavLink} to="/settings" aria-label="Settings" sx={navIconButtonSx}>
                <SettingsOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          <ColorModeToggle sx={navIconButtonSx} tooltipPlacement={placement} small />
          {!icons && <Box sx={{ flex: 1 }} />}
          {/* Phones and small tablets always have the icons, so there's nothing to fold. */}
          {!smallScreen && (
            <Tooltip
              describeChild
              placement={placement}
              title={
                <>
                  {toggleLabel}
                  <Box component="span" sx={{ display: 'block', fontWeight: 400, opacity: 0.8 }}>
                    Shortcut: {menuShortcut}
                  </Box>
                </>
              }
            >
              <IconButton
                aria-label={toggleLabel}
                aria-keyshortcuts={menuShortcut}
                onClick={toggle}
                sx={navIconButtonSx}
              >
                <ToggleIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </Box>
      {support}
      {!chatInMenu && chatWindow}
    </Box>
  )
}
