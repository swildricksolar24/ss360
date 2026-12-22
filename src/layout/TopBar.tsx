import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { Link as RouterLink, useLocation } from 'react-router'
import { ColorModeToggle } from '../app/ColorModeToggle'
import { HelperMenu } from '../features/auth/HelperMenu'
import { useSignedInUser } from '../features/auth/signedInUser'
import { ProfileMenu } from '../features/profile/ProfileMenu'
import { sections } from '../app/navigation'
import { layout } from '../theme'

/** Breadcrumb from the address: the section, then the record (e.g. an account number). */
function useCrumbs() {
  const { pathname, search } = useLocation()
  const [first, second, third, fourth, fifth] = pathname.split('/').filter(Boolean)
  // Settings opens from the profile menu, so it isn't one of the left menu's sections.
  if (first === 'settings') return [{ label: 'Settings', to: undefined }]
  const section = sections.find((s) => s.path === `/${first}`)
  if (!section) return []
  if (!second) return [{ label: section.label, to: undefined }]
  const list = { label: section.label, to: section.path }
  const record = decodeURIComponent(second)
  // A saved proposal has its own page under its account.
  if (third === 'proposals' && fourth && fourth !== 'new') {
    const account = { label: record, to: `/accounts/${second}/proposals` }
    return fifth === 'edit'
      ? [
          list,
          account,
          { label: fourth, to: pathname.replace(/\/edit$/, '') },
          { label: 'Edit Proposal', to: undefined },
        ]
      : [list, account, { label: fourth, to: undefined }]
  }
  if (fourth === 'new')
    return [
      list,
      { label: record, to: pathname.replace(/\/new$/, search) },
      { label: 'Add Proposal', to: undefined },
    ]
  return fourth === 'edit'
    ? [
        list,
        { label: record, to: pathname.replace(/\/edit$/, search) },
        { label: 'Project Details', to: undefined },
      ]
    : [list, { label: record, to: undefined }]
}

/** Round 12 top bar: breadcrumb on the left; dark-mode switch and the profile menu on the right. */
export function TopBar() {
  const crumbs = useCrumbs()
  const user = useSignedInUser()
  return (
    <Box
      component="header"
      sx={{
        minHeight: layout.topBarHeight,
        flexShrink: 0,
        display: 'flex',
        displayPrint: 'none',
        alignItems: 'center',
        gap: 1.5,
        py: 1.25,
        pl: { xs: 2, md: 2.5 },
        pr: { xs: 2, md: 3.5 },
        bgcolor: 'background.default',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Box
        component="nav"
        aria-label="Breadcrumb"
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          typography: 'body2',
          color: 'text.secondary',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        }}
      >
        {crumbs.map((c) =>
          c.to ? (
            // Phones only have room for the current page's name.
            <Box key={c.label} component="span" sx={{ display: { xs: 'none', sm: 'contents' } }}>
              <Link
                component={RouterLink}
                to={c.to}
                color="text.secondary"
                underline="always"
                sx={{ fontWeight: 500 }}
              >
                {c.label}
              </Link>
              <span aria-hidden="true">/</span>
            </Box>
          ) : (
            <Box
              key={c.label}
              component="b"
              aria-current="page"
              sx={{ color: 'text.primary', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              {c.label}
            </Box>
          ),
        )}
      </Box>
      {/* Help stays in reach on every page: the prototype's sign-in menu, then light/dark, then the profile menu. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <HelperMenu />
        <ColorModeToggle />
        <ProfileMenu user={user} />
      </Box>
    </Box>
  )
}
