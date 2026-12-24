import ArrowBack from '@mui/icons-material/ArrowBack'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import type SvgIcon from '@mui/material/SvgIcon'
import Tooltip from '@mui/material/Tooltip'
import { useEffect, useRef, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import { CountBadge } from '../components/data'
import { layout, motion, radius, size, textStyle } from '../theme'
import { MenuGroup } from './MenuGroup'
import { MenuToggle } from './MenuToggle'
import { navItemSx } from './navItemSx'

export interface SectionMenuItem {
  id: string
  label: string
  icon: typeof SvgIcon
  to: string
  count?: number
  /** Why the item needs attention, e.g. "needs changes". */
  warning?: string
  current: boolean
}

export interface SectionMenu {
  /** Names the menu, e.g. "Account". */
  label: string
  /** What is open: the customer's name, or "Settings". */
  title: string
  subtitle?: string
  /** Stands for the title while the menu is icons. */
  icon: typeof SvgIcon
  /** Up a level, e.g. "All Accounts". */
  back?: { label: string; to: string }
  /** Under the title, e.g. the property address. */
  extra?: ReactNode
  groups: { heading?: string; items: SectionMenuItem[] }[]
  /** What people start from here most, always in reach at the bottom. Without `to` it is switched off. */
  action?: { label: string; icon: typeof SvgIcon; to?: string }
}

export interface SectionNavProps {
  menu: SectionMenu
  /** column: beside the page. list: inside the phone's menu, always with names. */
  form?: 'column' | 'list'
  folded?: boolean
  onToggle?: () => void
}

const nameOf = ({ label, count, warning }: SectionMenuItem) =>
  `${label}${count === undefined ? '' : ` (${count})`}${warning ? `, ${warning}` : ''}`

/**
 * The second menu, for what is open: an account or Settings. Says where you are and how to go back,
 * then lists its pages with how much is in each.
 */
export function SectionNav({ menu, form = 'column', folded = false, onToggle }: SectionNavProps) {
  const { label, title, subtitle, icon: TitleIcon, back, extra, groups, action } = menu
  const current = useRef<HTMLAnchorElement>(null)
  const currentId = groups.flatMap((g) => g.items).find((item) => item.current)?.id
  // On a short screen the open item can be further down the menu than fits.
  useEffect(() => {
    current.current?.scrollIntoView?.({ block: 'nearest' })
  }, [currentId, folded])
  const column = form === 'column'
  const edge = { flexShrink: 0, mx: -1.5, px: 1.5 }

  return (
    <Box
      component="nav"
      aria-label={label}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        displayPrint: 'none',
        px: 1.5,
        bgcolor: 'st.panel',
        ...(column
          ? {
              boxSizing: 'border-box',
              width: folded ? layout.sectionMenuCollapsedWidth : layout.sectionMenuWidth,
              transition: `width ${motion.menu}ms ease`,
              '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
              flexShrink: 0,
              overflow: 'hidden',
              pb: 1,
              borderRight: 1,
              borderColor: 'divider',
            }
          : { border: 1, borderColor: 'divider', borderRadius: `${radius.card}px`, pb: 1.5 }),
      }}
    >
      <Box sx={{ ...edge, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        {folded ? (
          <Tooltip title={title} placement="right">
            <Box
              role="img"
              aria-label={title}
              sx={{
                display: 'grid',
                placeItems: 'center',
                mx: 'auto',
                width: size.controlSmall,
                height: size.controlSmall,
                borderRadius: `${radius.control}px`,
                bgcolor: 'st.pill',
                color: 'st.soft',
              }}
            >
              <TitleIcon fontSize="small" />
            </Box>
          </Tooltip>
        ) : (
          <>
            {back && (
              <Link
                component={RouterLink}
                to={back.to}
                color="text.secondary"
                underline="hover"
                sx={{ ...textStyle.tiny, display: 'inline-flex', alignItems: 'center', gap: 0.5, mb: 1 }}
              >
                <ArrowBack sx={{ fontSize: 16 }} />
                {back.label}
              </Link>
            )}
            <Box sx={{ ...textStyle.itemTitle, overflowWrap: 'anywhere' }}>{title}</Box>
            {subtitle && <Box sx={{ ...textStyle.tiny, color: 'text.secondary' }}>{subtitle}</Box>}
            {column && extra && <Box sx={{ mt: 1.5 }}>{extra}</Box>}
          </>
        )}
      </Box>

      <Box
        sx={{
          ...(column && { flex: 1, minHeight: 0, overflowX: 'hidden', overflowY: 'auto' }),
          scrollbarWidth: folded ? 'none' : 'thin',
          mx: -1.5,
          px: folded ? 1 : 1.5,
          py: 1,
        }}
      >
        {groups.map(({ heading, items }, index) => (
          <MenuGroup key={heading ?? index} heading={heading} folded={folded} first={index === 0}>
            {items.map((item) => {
              const { id, icon: Icon, to, count, warning } = item
              return (
                <Tooltip key={id} title={folded ? nameOf(item) : ''} placement="right">
                  <Box
                    component={RouterLink}
                    ref={item.current ? current : undefined}
                    to={to}
                    className={item.current ? 'active' : undefined}
                    aria-current={item.current ? 'page' : undefined}
                    aria-label={nameOf(item)}
                    sx={{
                      ...navItemSx,
                      position: 'relative',
                      justifyContent: folded ? 'center' : 'flex-start',
                      gap: 1.25,
                      px: folded ? 0 : 1.25,
                      minHeight: column ? size.controlSmall : size.control,
                    }}
                  >
                    <Icon fontSize="small" />
                    {!folded && (
                      <Box component="span" sx={{ flexGrow: 1 }}>
                        {item.label}
                      </Box>
                    )}
                    {/* As icons, only what needs attention keeps its count. */}
                    {count !== undefined && (!folded || warning) && (
                      <Box
                        component="span"
                        sx={{
                          display: 'flex',
                          ...(folded && { position: 'absolute', top: 1, right: 1 }),
                        }}
                      >
                        <CountBadge count={count} warning={Boolean(warning)} small={folded} />
                      </Box>
                    )}
                  </Box>
                </Tooltip>
              )
            })}
          </MenuGroup>
        ))}
      </Box>

      {action && (
        <Box sx={{ flexShrink: 0, pb: column ? 1 : 0, mx: folded ? -0.5 : 0 }}>
          <Tooltip title={folded ? action.label : ''} placement="right">
            {/* A switched-off button can't show its own name on hover. */}
            <span>
              <Button
                fullWidth
                size="small"
                variant="contained"
                aria-label={action.label}
                disabled={!action.to}
                {...(action.to && { component: RouterLink, to: action.to })}
                sx={{ minWidth: 0, ...(folded && { px: 0 }), whiteSpace: 'nowrap' }}
              >
                <action.icon fontSize="small" />
                {!folded && (
                  <Box component="span" sx={{ ml: 0.75 }}>
                    {action.label}
                  </Box>
                )}
              </Button>
            </span>
          </Tooltip>
        </Box>
      )}
      {column && onToggle && (
        <Box
          sx={{
            ...edge,
            display: 'flex',
            justifyContent: folded ? 'center' : 'flex-start',
            pt: 1,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <MenuToggle name={`${label.toLowerCase()} menu`} folded={folded} shortcut="]" onToggle={onToggle} />
        </Box>
      )}
    </Box>
  )
}
