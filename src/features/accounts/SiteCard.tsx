import HomeWorkOutlined from '@mui/icons-material/HomeWorkOutlined'
import Box from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'
import type { Site } from '../../api/types'
import { radius, size, textStyle } from '../../theme'

const oneLine = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const

/** A site in a side menu: its street, town, number and the dealer's name for it. */
export function SiteLines({ site }: { site: Site }) {
  const [street, ...town] = site.address.split(',')
  const small = { ...textStyle.tiny, fontWeight: 400, color: 'text.secondary' }
  return (
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Box sx={{ ...textStyle.label, ...oneLine }}>{street}</Box>
      <Box sx={{ ...small, ...oneLine }}>{town.join(',').trim()}</Box>
      <Box sx={{ ...small, mt: 0.25 }}>
        Site #{' '}
        <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>
          {site.siteNumber}
        </Box>
      </Box>
      {site.siteName && <Box sx={{ ...small, ...oneLine }}>{site.siteName}</Box>}
    </Box>
  )
}

/** The site a proposal is for, at the top of its menu. Like the account's site switch, but it can't change. */
export function SiteCard({ site, icon = false }: { site: Site; icon?: boolean }) {
  const name = `${site.address}, Site # ${site.siteNumber}`
  if (icon)
    return (
      <Tooltip title={name} placement="right">
        {/* Takes focus, so the keyboard and touch can read it too. */}
        <Box
          role="img"
          aria-label={`Site: ${name}`}
          tabIndex={0}
          sx={{
            alignSelf: 'center',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: size.menuIcon,
            height: size.menuIcon,
            color: 'text.secondary',
          }}
        >
          <HomeWorkOutlined fontSize="small" />
        </Box>
      </Tooltip>
    )
  return (
    <Box
      sx={{
        flexShrink: 0,
        mb: 0.5,
        px: 1.25,
        py: 1,
        display: 'flex',
        border: 1,
        borderColor: 'divider',
        borderRadius: `${radius.control}px`,
        bgcolor: 'background.paper',
      }}
    >
      <SiteLines site={site} />
    </Box>
  )
}
