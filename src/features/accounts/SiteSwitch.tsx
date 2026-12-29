import Add from '@mui/icons-material/Add'
import Check from '@mui/icons-material/Check'
import ExpandMore from '@mui/icons-material/ExpandMore'
import FormatListBulleted from '@mui/icons-material/FormatListBulleted'
import HomeWorkOutlined from '@mui/icons-material/HomeWorkOutlined'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListSubheader from '@mui/material/ListSubheader'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import { useEffect, useId, useState, type MouseEvent } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import type { Site } from '../../api/types'
import { StatusChip } from '../../components/data'
import { navIconButtonSx } from '../../layout/navItemSx'
import { layout, radius, size, textStyle } from '../../theme'
import { rememberSite, recentSites } from './recentSites'
import type { AccountSiteSwitch } from './useAccountMenu'

/** What the account page reads from the address's state to open the Add Site form. */
export const addSiteRequest = 'add-site'

const street = (address: string) => address.split(',')[0]
const town = (address: string) => address.split(',').slice(1).join(',').trim()

/** How many other sites have an order sent back, said in a few words. */
function othersText(n: number) {
  return n ? `${n} other ${n === 1 ? 'site needs' : 'sites need'} you` : undefined
}

export interface SiteSwitchProps {
  site: AccountSiteSwitch
  /** Folded menu or phone: an icon that names the site on hover. */
  icon?: boolean
}

/**
 * The site on screen, at the top of the account menu's Site part. It opens a menu of the sites opened
 * most recently, See All Sites (on accounts with more than one) and Add Site.
 */
export function SiteSwitch({ site, icon = false }: SiteSwitchProps) {
  const { accountNumber, sites, current, pathFor, listPath, needsYou, canAdd } = site
  const shown = sites.find((s) => s.siteNumber === current)
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const menuId = useId()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => rememberSite(accountNumber, current), [accountNumber, current])

  if (!shown) return null
  const others = sites.filter((s) => s.siteNumber !== current && needsYou(s.siteNumber)).length
  const name = `Site: ${shown.address}, Site # ${shown.siteNumber}${shown.siteName ? `, ${shown.siteName}` : ''}, ${shown.siteStatus}${needsYou(current) ? ', needs you' : ''}. Switch or add sites${others ? `. ${othersText(others)}` : ''}`
  const open = (event: MouseEvent<HTMLElement>) => setAnchor(event.currentTarget)
  const close = () => setAnchor(null)
  const trigger = {
    'aria-label': name,
    'aria-haspopup': 'menu' as const,
    'aria-expanded': anchor ? true : undefined,
    'aria-controls': anchor ? menuId : undefined,
    onClick: open,
  }

  return (
    <>
      {icon ? (
        <Tooltip
          title={`${street(shown.address)}${others ? `, ${othersText(others)}` : ''}`}
          placement="right"
        >
          <IconButton {...trigger} sx={{ ...navIconButtonSx, alignSelf: 'center' }}>
            <HomeWorkOutlined fontSize="small" />
            {others > 0 && (
              <Box
                component="span"
                aria-hidden
                sx={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  width: size.dot,
                  height: size.dot,
                  borderRadius: '50%',
                  bgcolor: 'warning.main',
                }}
              />
            )}
          </IconButton>
        </Tooltip>
      ) : (
        <Box sx={{ flexShrink: 0, mb: 0.5 }}>
          <ButtonBase
            {...trigger}
            sx={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              px: 1.25,
              py: 1,
              textAlign: 'left',
              border: 1,
              borderColor: anchor ? 'secondary.main' : 'divider',
              borderRadius: `${radius.control}px`,
              bgcolor: 'background.paper',
              '&:hover': { borderColor: 'text.secondary' },
              '&:focus-visible': {
                outline: 3,
                outlineStyle: 'solid',
                outlineColor: 'st.focus',
                outlineOffset: 2,
              },
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box
                sx={{
                  ...textStyle.label,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {street(shown.address)}
              </Box>
              <Box
                sx={{
                  ...textStyle.tiny,
                  fontWeight: 400,
                  color: 'text.secondary',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {town(shown.address)}
              </Box>
              <Box sx={{ ...textStyle.tiny, fontWeight: 400, color: 'text.secondary', mt: 0.25 }}>
                Site #{' '}
                <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>
                  {shown.siteNumber}
                </Box>
              </Box>
              {shown.siteName && (
                <Box
                  sx={{
                    ...textStyle.tiny,
                    fontWeight: 400,
                    color: 'text.secondary',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {shown.siteName}
                </Box>
              )}
            </Box>
            <ExpandMore fontSize="small" sx={{ color: 'text.secondary', flexShrink: 0 }} />
          </ButtonBase>
          {others > 0 && (
            <Box sx={{ ...textStyle.tiny, color: 'warning.main', px: 0.5, pt: 0.5 }}>
              {othersText(others)}
            </Box>
          )}
        </Box>
      )}
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        anchorOrigin={{ vertical: icon ? 'top' : 'bottom', horizontal: icon ? 'right' : 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{
          paper: { sx: { minWidth: layout.siteSwitchMenuWidth, maxWidth: layout.sitePickerMaxWidth } },
          list: { 'aria-label': 'Sites', dense: true },
        }}
      >
        {sites.length > 1 && (
          <ListSubheader sx={{ ...textStyle.tiny, lineHeight: 2.5, bgcolor: 'transparent' }}>
            Recent sites
          </ListSubheader>
        )}
        {recentSites(accountNumber, sites, current).map((s) => (
          <MenuItem
            key={s.siteNumber}
            component={RouterLink}
            to={pathFor(s.siteNumber)}
            selected={s.siteNumber === current}
            aria-current={s.siteNumber === current ? 'page' : undefined}
            onClick={close}
            sx={{
              gap: 1,
              alignItems: 'flex-start',
              '&.Mui-focusVisible, &:focus-visible': { outlineOffset: -3 },
            }}
          >
            <ListItemIcon sx={{ pt: 0.25 }}>
              {s.siteNumber === current && <Check fontSize="small" sx={{ color: 'secondary.main' }} />}
            </ListItemIcon>
            <SiteLine site={s} needsYou={needsYou(s.siteNumber)} />
          </MenuItem>
        ))}
        {(listPath || canAdd) && <Divider />}
        {listPath && (
          <MenuItem component={RouterLink} to={listPath} onClick={close}>
            <ListItemIcon>
              <FormatListBulleted fontSize="small" />
            </ListItemIcon>
            See All Sites ({sites.length})
          </MenuItem>
        )}
        {canAdd && (
          <MenuItem
            onClick={() => {
              close()
              // The page owns the form; this asks it to open it, without leaving the page.
              void navigate(location.pathname + location.search, {
                replace: true,
                state: { request: addSiteRequest },
              })
            }}
          >
            <ListItemIcon>
              <Add fontSize="small" />
            </ListItemIcon>
            Add Site
          </MenuItem>
        )}
      </Menu>
    </>
  )
}

/** A site in the menu: its address, then its number and status. */
function SiteLine({ site, needsYou }: { site: Site; needsYou: boolean }) {
  return (
    <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 1.5, whiteSpace: 'normal' }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ ...textStyle.label, overflowWrap: 'anywhere' }}>{site.address}</Box>
        <Box sx={{ ...textStyle.tiny, fontWeight: 400, color: 'text.secondary' }}>
          {site.siteNumber}, {site.siteStatus}
        </Box>
      </Box>
      {needsYou && <StatusChip label="Needs you" tone="warning" />}
    </Box>
  )
}
