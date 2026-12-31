import KeyboardDoubleArrowLeft from '@mui/icons-material/KeyboardDoubleArrowLeft'
import KeyboardDoubleArrowRight from '@mui/icons-material/KeyboardDoubleArrowRight'
import ArrowBack from '@mui/icons-material/ArrowBack'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, type MouseEvent } from 'react'
import { Link as RouterLink } from 'react-router'
import type { Site } from '../../api/types'
import { CountBadge } from '../../components/data'
import { navIconButtonSx, navItemSx } from '../../layout/navItemSx'
import { sectionShortcut } from '../../layout/useMenuFocus'
import { layout, motion, radius, size, textStyle } from '../../theme'
import { fillText } from './detailSections'
import { FillIcon } from './FillIcon'
import { goToSection, useSectionOnScreen } from './useSectionOnScreen'
import { SiteCard } from './SiteCard'
import { SiteSwitch } from './SiteSwitch'
import type { AccountMenuItem, AccountSiteSwitch } from './useAccountMenu'

/**
 * column: a menu of its own beside the main one, on a computer. icons: under Accounts in the main
 * menu, on phones and small tablets, where the main menu is always icons.
 */
export type AccountMenuForm = 'column' | 'icons'

export interface AccountMenuProps {
  items: AccountMenuItem[]
  form: AccountMenuForm
  /** The site on screen and the way to switch or add one, at the top of the Site part. */
  site?: AccountSiteSwitch
  /** For a proposal: the site it's for, in the same place, which can't be switched. */
  fixedSite?: Site
  /** The account's single page is on screen: items scroll to their part of it and light up as it's read. */
  onePage?: boolean
  /** Whose menu it is. A proposal has one of its own, in place of its account's. */
  name?: 'Account' | 'Proposal'
  /** Its parts, each under a heading. A hidden one is only read out, with a line between the parts. */
  sections?: readonly { id: string; heading: string; hideHeading?: boolean }[]
  /** Where the arrow beside the heading goes. */
  back?: { to: string; label: string }
  /** The column's heading, e.g. the account number. */
  title?: string
  /** The column is folded to its icons. */
  collapsed?: boolean
  /** The column's fold button. Without it, the column has none. */
  onToggle?: () => void
}

const nameOf = ({ label, count, warning, fill, fillNote }: AccountMenuItem) =>
  [
    `${label}${count === undefined ? '' : ` (${count})`}`,
    warning,
    fill && (fillNote || fill !== 'partial' ? fillText(fill, fillNote) : undefined),
  ]
    .filter(Boolean)
    .join(', ')

/** For the items that are buttons, so they look like the links. */
const buttonReset = {
  appearance: 'none',
  border: 0,
  bgcolor: 'transparent',
  textAlign: 'left',
  cursor: 'pointer',
} as const

const accountSections: NonNullable<AccountMenuProps['sections']> = [
  { id: 'site', heading: 'Site' },
  { id: 'account', heading: 'Account' },
]

/**
 * The open account's own menu, in two parts. Site starts with the site on screen, which switches to
 * another or adds one, then List (a page of every site, with more than one), the Details cards with how
 * filled in each is, and the site's tables; Account has the contacts and referrals. Everything but List
 * is one scrolling page: there the items take you to their part and light up as you read it. On a computer it's a second side menu, 8px from
 * the main one, as in House Cue: a heading, the pages, and a button that folds it to its icons (] does
 * the same).
 */
export function AccountMenu({
  items,
  form,
  name = 'Account',
  sections = accountSections,
  back = { to: '/accounts', label: 'Back to Accounts' },
  title,
  site,
  fixedSite,
  onePage = false,
  collapsed = false,
  onToggle,
}: AccountMenuProps) {
  const current = useRef<HTMLAnchorElement>(null)
  const anchors = items.flatMap((item) => (item.anchor ? [item.anchor] : []))
  const [onScreen, pick] = useSectionOnScreen(anchors, onePage)
  const isCurrent = (item: AccountMenuItem) => item.current || (onePage && item.anchor === onScreen)
  const currentId = items.find(isCurrent)?.id
  // On a short screen the open item can be further down the menu than fits.
  useEffect(() => {
    current.current?.scrollIntoView?.({ block: 'nearest' })
  }, [currentId, form])

  const icons = form === 'icons' || collapsed
  const toggleLabel = `${collapsed ? 'Expand' : 'Minimize'} ${name.toLowerCase()} menu`

  const link = (item: AccountMenuItem) => {
    const { id, label, icon: Icon, to, anchor, count, warning, fill } = item
    const lit = isCurrent(item)
    // On the right, in one column: a table's count, or how filled in a Details card is.
    const mark = fill ? (
      <FillIcon fill={fill} size={icons ? 14 : undefined} />
    ) : (
      count !== undefined && <CountBadge count={count} warning={Boolean(warning)} small={icons} />
    )
    // On the single page, a part of it is scrolled to rather than opened.
    const inPage = onePage && anchor
    const where = inPage
      ? {
          component: 'a',
          href: `#${anchor}`,
          onClick: (event: MouseEvent) => {
            event.preventDefault()
            goToSection(anchor)
            pick(anchor)
          },
        }
      : item.onSelect
        ? { component: 'button', type: 'button', onClick: item.onSelect }
        : { component: RouterLink, to }
    return (
      <Tooltip key={id} title={icons ? `${label}${warning ? `, ${warning}` : ''}` : ''} placement="right">
        <Box
          {...where}
          ref={lit ? current : undefined}
          className={lit ? 'active' : undefined}
          aria-current={lit ? (inPage ? 'location' : 'page') : undefined}
          aria-label={nameOf(item)}
          sx={{
            ...navItemSx,
            minHeight: size.control,
            ...(!inPage && item.onSelect && buttonReset),
            ...(icons ? { justifyContent: 'center', position: 'relative' } : { gap: 1, px: 1 }),
          }}
        >
          <Icon fontSize="small" />
          {icons ? (
            <Box component="span" sx={{ position: 'absolute', top: 2, right: 2, display: 'flex' }}>
              {mark}
            </Box>
          ) : (
            <>
              <Box component="span" sx={{ flexGrow: 1, minWidth: 0, whiteSpace: 'normal', py: 0.5 }}>
                {label}
              </Box>
              {/* As wide as a circle, so circles and counts line up. Without one, the name gets the room. */}
              {mark && (
                <Box
                  component="span"
                  sx={{ display: 'flex', justifyContent: 'center', minWidth: size.menuMark, flexShrink: 0 }}
                >
                  {mark}
                </Box>
              )}
            </>
          )}
        </Box>
      </Tooltip>
    )
  }

  const filled = sections.filter(
    ({ id }) => (id === 'site' && (site || fixedSite)) || items.some((i) => i.section === id),
  )
  const list = filled.map(({ id, heading, hideHeading }, i) => (
    <Box
      key={id}
      role="group"
      aria-label={heading}
      sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}
    >
      {icons || hideHeading ? (
        i > 0 && <Box aria-hidden sx={{ borderTop: 1, borderColor: 'divider', mx: 1, my: 0.75 }} />
      ) : (
        <Box
          aria-hidden
          sx={{ ...textStyle.menuHeading, color: 'text.secondary', px: 1, pt: i > 0 ? 1.5 : 0.5, pb: 0.5 }}
        >
          {heading}
        </Box>
      )}
      {id === 'site' && site && <SiteSwitch site={site} icon={icons} />}
      {id === 'site' && fixedSite && <SiteCard site={fixedSite} icon={icons} />}
      {items
        .filter((item) => item.section === id)
        .flatMap((item) =>
          item.dividerAfter
            ? [
                link(item),
                <Box
                  key={`${item.id}-line`}
                  aria-hidden
                  sx={{ borderTop: 1, borderColor: 'divider', mx: 1, my: 0.75 }}
                />,
              ]
            : [link(item)],
        )}
    </Box>
  ))

  if (form === 'icons')
    return (
      <Box
        component="nav"
        aria-label={name}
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
      aria-label={name}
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
        {/* Back to the list of accounts. Folded, it also names the account. */}
        <Tooltip
          title={collapsed && title ? `${back.label} (${name} ${title})` : back.label}
          placement="right"
        >
          <IconButton component={RouterLink} to={back.to} aria-label={back.label} sx={navIconButtonSx}>
            <ArrowBack fontSize="small" />
          </IconButton>
        </Tooltip>
        {!collapsed && (
          <Box sx={{ minWidth: 0 }}>
            <Typography
              component="span"
              sx={{ ...textStyle.menuHeading, display: 'block', color: 'text.secondary' }}
            >
              {name}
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
