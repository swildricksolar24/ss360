import Box from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'
import { NavLink } from 'react-router'
import { useOrders } from '../api/orders'
import { sectionGroupsFor } from '../app/navigation'
import { CountBadge } from '../components/data'
import { useRole } from '../features/auth/signedInUser'
import { size } from '../theme'
import { MenuGroup } from './MenuGroup'
import { navItemSx } from './navItemSx'

/** The portal's sections, in groups. Orders shows a dealer how many were sent back to them. */
export function MainSections({ folded = false }: { folded?: boolean }) {
  const role = useRole()
  const orders = useOrders(role === 'Dealer').data
  const sentBack =
    role === 'Dealer' ? (orders?.filter((o) => o.orderStatus === 'Attention Required').length ?? 0) : 0
  const needs = `${sentBack} ${sentBack === 1 ? 'needs' : 'need'} changes`

  return sectionGroupsFor(role).map(({ heading, sections }, index) => (
    <MenuGroup key={heading ?? index} heading={heading} folded={folded}>
      {sections.map(({ id, label, path, icon: Icon }) => {
        const count = id === 'orders' ? sentBack : 0
        return (
          <Tooltip key={id} title={folded ? `${label}${count ? `, ${needs}` : ''}` : ''} placement="right">
            <Box
              component={NavLink}
              to={path}
              aria-label={label}
              aria-description={count ? needs : undefined}
              sx={{
                ...navItemSx,
                position: 'relative',
                justifyContent: folded ? 'center' : 'flex-start',
                gap: 1.25,
                minHeight: folded ? size.controlSmall : size.control,
                px: 1.25,
                fontSize: 15,
              }}
            >
              <Icon fontSize="small" />
              {!folded && (
                <Box component="span" sx={{ flexGrow: 1 }}>
                  {label}
                </Box>
              )}
              {count > 0 && (
                <Box
                  component="span"
                  aria-hidden
                  sx={
                    folded ? { position: 'absolute', top: 2, right: 2, display: 'flex' } : { display: 'flex' }
                  }
                >
                  <CountBadge count={count} warning small={folded} />
                </Box>
              )}
            </Box>
          </Tooltip>
        )
      })}
    </MenuGroup>
  ))
}
