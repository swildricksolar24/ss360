import KeyboardDoubleArrowLeft from '@mui/icons-material/KeyboardDoubleArrowLeft'
import KeyboardDoubleArrowRight from '@mui/icons-material/KeyboardDoubleArrowRight'
import PersonOutline from '@mui/icons-material/PersonOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useEffect, useRef } from 'react'
import { Link as RouterLink } from 'react-router'
import { CountBadge } from '../../components/data'
import { navIconButtonSx, navItemSx } from '../../layout/navItemSx'
import { sectionShortcut } from '../../layout/useMenuFocus'
import { layout, motion, radius, size, textStyle } from '../../theme'
import type { AccountMenuItem } from './useAccountMenu'

/**
 * column: a menu of its own beside the main one, on a computer. icons: under Accounts in the main
 * menu, on phones and small tablets, where the main menu is always icons.
 */
export type AccountMenuForm = 'column' | 'icons'

export interface AccountMenuProps {
  items: AccountMenuItem[]
  form: AccountMenuForm
  /** The column's heading, e.g. the account number. */
  title?: string
  /** The column is folded to its icons. */
  collapsed?: boolean
  /** The column's fold button. Without it, the column has none. */
  onToggle?: () => void
}

const nameOf = ({ label, count, warning }: AccountMenuItem) =>
  `${label}${count === undefined ? '' : ` (${count})`}${warning ? `, ${warning}` : ''}`

/**
 * The open account's own menu: its pages, with how much is in each. On a computer it's a second side
 * menu, 8px from the main one, as in House Cue: a heading, the pages, and a button that folds it to
 * its icons (] does the same).
 */
export function AccountMenu({ items, form, title, collapsed = false, onToggle }: AccountMenuProps) {
  const current = useRef<HTMLAnchorElement>(null)
  const currentId = items.find((item) => item.current)?.id
  // On a short screen the open item can be further down the menu than fits.
  useEffect(() => {
    current.current?.scrollIntoView?.({ block: 'nearest' })
  }, [currentId, form])

  const icons = form === 'icons' || collapsed
  const toggleLabel = collapsed ? 'Expand account menu' : 'Minimize account menu'

  const list = items.map((item) => {
    const { id, label, icon: Icon, to, count, warning } = item
    const badge = count !== undefined && <CountBadge count={count} warning={Boolean(warning)} small={icons} />
    return (
      <Tooltip key={id} title={icons ? `${label}${warning ? `, ${warning}` : ''}` : ''} placement="right">
        <Box
          component={RouterLink}
          ref={item.current ? current : undefined}
          to={to}
          className={item.current ? 'active' : undefined}
          aria-current={item.current ? 'page' : undefined}
          aria-label={nameOf(item)}
          sx={{
            ...navItemSx,
            minHeight: size.control,
            ...(icons ? { justifyContent: 'center', position: 'relative' } : { gap: 1.25, px: 1.25 }),
          }}
        >
          <Icon fontSize="small" />
          {icons ? (
            <Box component="span" sx={{ position: 'absolute', top: 2, right: 2, display: 'flex' }}>
              {badge}
            </Box>
          ) : (
            <>
              <Box component="span" sx={{ flexGrow: 1 }}>
                {label}
              </Box>
              {badge}
            </>
          )}
        </Box>
      </Tooltip>
    )
  })

  if (form === 'icons')
    return (
      <Box
        component="nav"
        aria-label="Account"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 0.25,
          flexShrink: 0,
          my: 0.25,
          border: 1,
          borderColor: 'divider',
          borderRadius: `${radius.card}px`,
          bgcolor: 'st.panel',
          displayPrint: 'none',
        }}
      >
        {list}
      </Box>
    )

  return (
    <Box
      component="nav"
      aria-label="Account"
      sx={{
        width: collapsed ? layout.sideNavCollapsedWidth : layout.accountMenuWidth,
        height: '100%',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.25,
        p: 1.5,
        overflow: 'hidden',
        bgcolor: 'st.panel',
        border: 1,
        borderTop: 0,
        borderColor: 'divider',
        borderRadius: `0 0 ${radius.card}px ${radius.card}px`,
        transition: `width ${motion.menu}ms ease`,
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        displayPrint: 'none',
      }}
    >
      {/* Its heading: folded, an icon that names the account on hover. */}
      <Box
        sx={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: 1,
          minHeight: size.menuIcon,
          px: collapsed ? 0 : 1,
          pb: 1,
          mb: 0.5,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Tooltip title={collapsed && title ? `Account ${title}` : ''} placement="right">
          <PersonOutline fontSize="small" sx={{ color: 'text.secondary' }} />
        </Tooltip>
        {!collapsed && (
          <Box sx={{ minWidth: 0 }}>
            <Typography
              component="span"
              sx={{ ...textStyle.menuHeading, display: 'block', color: 'text.secondary' }}
            >
              Account
            </Typography>
            {title && (
              <Typography component="span" sx={{ ...textStyle.label, display: 'block' }} noWrap>
                {title}
              </Typography>
            )}
          </Box>
        )}
      </Box>
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          scrollbarWidth: collapsed ? 'none' : 'thin',
          mx: -1.5,
          px: 1.5,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.25,
        }}
      >
        {list}
      </Box>
      {onToggle && (
        <Box
          sx={{
            flexShrink: 0,
            display: 'flex',
            justifyContent: collapsed ? 'center' : 'flex-end',
            pt: 1,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Tooltip
            describeChild
            placement={collapsed ? 'right' : 'top'}
            title={
              <>
                {toggleLabel}
                <Box component="span" sx={{ display: 'block', fontWeight: 400, opacity: 0.8 }}>
                  Shortcut: {sectionShortcut}
                </Box>
              </>
            }
          >
            <IconButton
              aria-label={toggleLabel}
              aria-keyshortcuts={sectionShortcut}
              onClick={onToggle}
              sx={navIconButtonSx}
            >
              {collapsed ? (
                <KeyboardDoubleArrowRight fontSize="small" />
              ) : (
                <KeyboardDoubleArrowLeft fontSize="small" />
              )}
            </IconButton>
          </Tooltip>
        </Box>
      )}
    </Box>
  )
}
