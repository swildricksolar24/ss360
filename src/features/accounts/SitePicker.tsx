import Box from '@mui/material/Box'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import type { Site } from '../../api/types'
import { StatusChip } from '../../components/data'
import { layout, textStyle } from '../../theme'

const label = 'Property address'

export interface SitePickerProps {
  sites: Site[]
  /** The site on screen. */
  picked: string
  onPick: (siteNumber: string) => void
  /** Marks a site with an order that was sent back. */
  needsYou?: (siteNumber: string) => boolean
  /** In the account's menu, which is narrow. */
  compact?: boolean
}

/** The address, then the site's number and status. */
function SiteLine({ site, needsYou, compact }: { site: Site; needsYou: boolean; compact?: boolean }) {
  return (
    <Box
      sx={{
        display: 'flex',
        // On a phone the chip goes underneath, so the address keeps the full width.
        flexDirection: { xs: 'column', sm: compact ? 'column' : 'row' },
        alignItems: { xs: 'flex-start', sm: compact ? 'flex-start' : 'center' },
        gap: { xs: 0.5, sm: 1.5 },
        width: '100%',
        whiteSpace: 'normal',
      }}
    >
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

/**
 * The property the account page is showing. A dropdown when the account has several, which switches
 * the page to another one; plain text when it has one.
 */
export function SitePicker({ sites, picked, onPick, needsYou = () => false, compact }: SitePickerProps) {
  const shown = sites.find((s) => s.siteNumber === picked)
  if (!shown) return null
  if (sites.length === 1)
    return (
      <Box>
        <Box sx={{ ...textStyle.tiny, color: 'text.secondary' }}>{label}</Box>
        <Box sx={{ mt: 0.25 }}>
          <SiteLine site={shown} needsYou={false} />
        </Box>
      </Box>
    )
  // The closed dropdown only shows one site, so say when a different one is waiting.
  const others = sites.filter((s) => s.siteNumber !== picked && needsYou(s.siteNumber)).length
  return (
    <TextField
      select
      fullWidth
      label={label}
      value={picked}
      onChange={(event) => onPick(event.target.value)}
      helperText={others ? `${others} other ${others === 1 ? 'site needs' : 'sites need'} you` : undefined}
      sx={{ maxWidth: layout.sitePickerMaxWidth, '& .MuiFormHelperText-root': { color: 'warning.main' } }}
      slotProps={{
        select: {
          renderValue: () => <SiteLine site={shown} needsYou={needsYou(picked)} compact={compact} />,
          MenuProps: { slotProps: { paper: { sx: { maxHeight: layout.siteListMaxHeight } } } },
        },
      }}
    >
      {sites.map((s) => (
        // The focus ring goes inside the row, or the list's edges would cut it off.
        <MenuItem
          key={s.siteNumber}
          value={s.siteNumber}
          sx={{ '&.Mui-focusVisible, &:focus-visible': { outlineOffset: -3 } }}
        >
          <SiteLine site={s} needsYou={needsYou(s.siteNumber)} />
        </MenuItem>
      ))}
    </TextField>
  )
}
