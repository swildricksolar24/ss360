import Box from '@mui/material/Box'
import { useEffect, useRef } from 'react'
import { Link as RouterLink } from 'react-router'
import type { Site } from '../../api/types'
import { StatusChip } from '../../components/data'
import { layout, radius, textStyle } from '../../theme'

export interface SitePickerProps {
  sites: Site[]
  /** The site on screen. */
  picked: string
  /** Where each site's box leads. */
  linkTo: (siteNumber: string) => string
  /** Marks a site with an order that was sent back. */
  needsYou?: (siteNumber: string) => boolean
}

/** One box per site. With several sites each box is a link that switches the page to that site. */
export function SitePicker({ sites, picked, linkTo, needsYou }: SitePickerProps) {
  const several = sites.length > 1
  const list = useRef<HTMLUListElement>(null)

  // With a long list, bring the picked site into view without moving the page.
  useEffect(() => {
    const box = list.current?.querySelector<HTMLElement>('[aria-current]')
    if (!list.current || !box) return
    const frame = list.current.getBoundingClientRect()
    const rect = box.getBoundingClientRect()
    if (rect.top < frame.top) list.current.scrollTop -= frame.top - rect.top
    else if (rect.bottom > frame.bottom) list.current.scrollTop += rect.bottom - frame.bottom
  }, [picked])

  return (
    <Box
      component="ul"
      ref={list}
      aria-label={several ? 'Sites' : 'Site'}
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0.25,
        display: 'grid',
        gap: 0.75,
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(0, 1fr)' },
        flex: 'none',
        maxHeight: layout.siteListMaxHeight,
        overflowY: 'auto',
        scrollbarWidth: 'thin',
      }}
    >
      {sites.map((s) => {
        const current = several && s.siteNumber === picked
        return (
          <Box component="li" key={s.siteNumber} sx={{ display: 'flex' }}>
            <Box
              {...(several && {
                component: RouterLink,
                to: linkTo(s.siteNumber),
                replace: true,
                'aria-current': current ? 'true' : undefined,
              })}
              sx={{
                flex: 1,
                minWidth: 0,
                px: 1.25,
                py: 1,
                borderRadius: `${radius.card}px`,
                border: 1,
                borderColor: current ? 'secondary.main' : 'divider',
                bgcolor: current ? 'st.selected' : 'background.paper',
                color: 'text.primary',
                textDecoration: 'none',
                ...(several && !current && { '&:hover': { bgcolor: 'action.hover' } }),
              }}
            >
              <Box sx={textStyle.label}>{s.address.split(',')[0]}</Box>
              <Box sx={{ ...textStyle.tiny, fontWeight: 400, color: 'text.secondary' }}>
                {s.siteNumber}, {several ? s.siteStatus : s.type}
              </Box>
              {several && needsYou?.(s.siteNumber) && (
                <Box sx={{ mt: 0.5 }}>
                  <StatusChip label="Needs you" tone="warning" />
                </Box>
              )}
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}
