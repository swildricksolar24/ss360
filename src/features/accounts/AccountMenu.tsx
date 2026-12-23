import Box from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'
import { useEffect, useRef } from 'react'
import { Link as RouterLink } from 'react-router'
import { CountBadge } from '../../components/data'
import { navItemSx } from '../../layout/navItemSx'
import { layout, radius, size } from '../../theme'
import type { AccountMenuItem } from './useAccountMenu'

/**
 * column: beside the page. nested: indented under Accounts in the main menu. icons: the same place,
 * on phones and small tablets, where the main menu is always icons.
 */
export type AccountMenuForm = 'column' | 'nested' | 'icons'

export interface AccountMenuProps {
  items: AccountMenuItem[]
  form: AccountMenuForm
}

const listSx = {
  column: {
    width: layout.accountMenuWidth,
    flexShrink: 0,
    overflowY: 'auto',
    scrollbarWidth: 'thin',
    p: 1.5,
    bgcolor: 'st.panel',
    borderRight: 1,
    borderColor: 'divider',
  },
  // The line lines up with the middle of the Accounts icon.
  nested: { flexShrink: 0, ml: 2.5, pl: 1, my: 0.25, borderLeft: 1, borderColor: 'st.accentLine' },
  icons: {
    flexShrink: 0,
    my: 0.25,
    border: 1,
    borderColor: 'divider',
    borderRadius: `${radius.card}px`,
    bgcolor: 'st.panel',
  },
} as const

const itemSx = {
  column: { gap: 1.25, px: 1.25, minHeight: size.control },
  nested: { gap: 1, px: 1.25, minHeight: size.controlSmall },
  icons: { justifyContent: 'center', position: 'relative', minHeight: size.control },
} as const

const nameOf = ({ label, count, warning }: AccountMenuItem) =>
  `${label}${count === undefined ? '' : ` (${count})`}${warning ? `, ${warning}` : ''}`

/** The open account's own menu: its nine pages, with how much is in each. */
export function AccountMenu({ items, form }: AccountMenuProps) {
  const current = useRef<HTMLAnchorElement>(null)
  const currentId = items.find((item) => item.current)?.id
  // On a short screen the open item can be further down the menu than fits.
  useEffect(() => {
    current.current?.scrollIntoView?.({ block: 'nearest' })
  }, [currentId, form])

  return (
    <Box
      component="nav"
      aria-label="Account"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 0.25,
        displayPrint: 'none',
        ...listSx[form],
      }}
    >
      {items.map((item) => {
        const { id, label, icon: Icon, to, count, warning } = item
        const badge = count !== undefined && (
          <CountBadge count={count} warning={Boolean(warning)} small={form === 'icons'} />
        )
        return (
          <Tooltip
            key={id}
            title={form === 'icons' ? `${label}${warning ? `, ${warning}` : ''}` : ''}
            placement="right"
          >
            <Box
              component={RouterLink}
              ref={item.current ? current : undefined}
              to={to}
              className={item.current ? 'active' : undefined}
              aria-current={item.current ? 'page' : undefined}
              aria-label={nameOf(item)}
              sx={{ ...navItemSx, ...itemSx[form] }}
            >
              {form !== 'nested' && <Icon fontSize="small" />}
              {form === 'icons' ? (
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
      })}
    </Box>
  )
}
