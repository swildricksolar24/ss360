import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { Link as RouterLink, useLocation } from 'react-router'
import { useAccount } from '../api/accounts'
import { sections } from '../app/navigation'
import { accountPath } from '../lib/paths'

/**
 * Breadcrumb from the address: the section, then the record. An account goes by its name, once the page
 * has it, rather than its number.
 */
function useCrumbs() {
  const { pathname, search } = useLocation()
  const [first, second, third, fourth, fifth] = pathname.split('/').filter(Boolean)
  const accountNumber = first === 'accounts' && second ? decodeURIComponent(second) : ''
  const detail = useAccount(accountNumber).data
  const accountName = detail?.account.name
  // Settings opens from the left menu's bottom row and the profile menu, so it isn't a section.
  if (first === 'settings') return [{ label: 'Settings', to: undefined }]
  const section = sections.find((s) => s.path === `/${first}`)
  if (!section) return []
  if (!second) return [{ label: section.label, to: undefined }]
  const list = { label: section.label, to: section.path }
  // The office's page about one dealer. Its address only has an id, which means nothing to a person.
  if (first === 'users') return [list, { label: 'User Details', to: undefined }]
  const record = accountName ?? decodeURIComponent(second)
  // A proposal or order belongs to one site: going back to the account stays on that site.
  const recordSite = () => {
    const proposal = detail?.proposals.find((p) => p.proposalNumber === decodeURIComponent(fourth))
    return detail && detail.sites.length > 1 ? proposal?.siteNumber : undefined
  }
  // A saved proposal has its own page under its account.
  if (third === 'proposals' && fourth && fourth !== 'new') {
    const account = { label: record, to: accountPath(accountNumber, 'proposals', recordSite()) }
    return fifth === 'edit'
      ? [
          list,
          account,
          { label: fourth, to: pathname.replace(/\/edit$/, '') },
          { label: 'Edit Proposal', to: undefined },
        ]
      : [list, account, { label: fourth, to: undefined }]
  }
  // An order opens inside its account. Its Orders tab could lead straight back here, so Details it is.
  if (third === 'orders' && fourth)
    return [
      list,
      { label: record, to: accountPath(accountNumber, 'details', recordSite()) },
      { label: `Order ${fourth}`, to: undefined },
    ]
  if (fourth === 'new')
    return [
      list,
      { label: record, to: pathname.replace(/\/new$/, search) },
      { label: 'Add Proposal', to: undefined },
    ]
  return [list, { label: record, to: undefined }]
}

/**
 * Where you are, at the top of a record's page, as in House Cue (there's no top bar): the section, then
 * the record. Each step but the last opens that page. A section's own page (Accounts, Sites...) has
 * none, so its heading is at the very top: there it would only repeat the heading.
 */
export function Breadcrumb() {
  const crumbs = useCrumbs()
  if (crumbs.length < 2) return null
  return (
    <Box
      component="nav"
      aria-label="Breadcrumb"
      sx={{
        mb: 2,
        minWidth: 0,
        displayPrint: 'none',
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
  )
}
