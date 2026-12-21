import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { Link as RouterLink, useLocation } from 'react-router'
import { ColorModeToggle } from '../app/ColorModeToggle'
import { HelperMenu } from '../features/auth/HelperMenu'
import { sections } from '../app/navigation'
import { layout } from '../theme'

/** Breadcrumb from the address: the section, then the record (e.g. an account number). */
function useCrumbs() {
  const [first, second] = useLocation().pathname.split('/').filter(Boolean)
  const section = sections.find((s) => s.path === `/${first}`)
  if (!section) return []
  return second
    ? [
        { label: section.label, to: section.path },
        { label: decodeURIComponent(second), to: undefined },
      ]
    : [{ label: section.label, to: undefined }]
}

/** Round 12 top bar: breadcrumb on the left, dark-mode switch on the right. */
export function TopBar() {
  const crumbs = useCrumbs()
  return (
    <Box
      component="header"
      sx={{
        minHeight: layout.topBarHeight,
        flexShrink: 0,
        display: 'flex',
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
            <Box key={c.label} component="span" sx={{ display: 'contents' }}>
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
      {/* Help stays in reach on every page: the prototype's sign-in menu, then light/dark. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <HelperMenu />
        <ColorModeToggle />
      </Box>
    </Box>
  )
}
