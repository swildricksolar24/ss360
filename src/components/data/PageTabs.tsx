import Box from '@mui/material/Box'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import { Link as RouterLink } from 'react-router'
import { radius, size, textStyle } from '../../theme'

export interface PageTab<V extends string> {
  value: V
  label: string
  /** Shown as "Label (n)", like the live portal. */
  count?: number
  /** Where the tab leads, for tabs with their own address. */
  to?: string
  /** Puts an orange dot on the tab, or turns its badge orange. The text says why, for screen readers. */
  warning?: string
}

export interface PageTabsProps<V extends string> {
  label: string
  tabs: PageTab<V>[]
  value: V
  /** Not needed when the tabs are links. */
  onChange?: (value: V) => void
  /** For a page's main navigation: tabs only as wide as their labels, with the counts as badges. */
  compact?: boolean
  /** The id of the panel the tabs change. The open tab is then `${panelId}-tab`, to name it with. */
  panelId?: string
}

/**
 * On small laptops compact tabs are tighter, so an account's eight fit without scrolling. Phones and
 * tablets scroll anyway, and keep the normal size.
 */
const tighter = <T,>(normal: T, tight: T) => ({ xs: normal, md: tight, lg: normal })

/** Inside the tab, because the strip clips anything outside it. */
const focusSx = {
  '& .MuiTab-root.Mui-focusVisible': {
    outline: 3,
    outlineStyle: 'solid',
    outlineColor: 'st.focus',
    outlineOffset: -3,
  },
}

/** Low, except on phones and tablets, where the tabs are tapped. */
const compactHeight = { xs: size.control, md: size.controlSmall }

const compactSx = {
  minHeight: compactHeight,
  '& .MuiTab-root': {
    minWidth: 0,
    fontSize: tighter(textStyle.button.fontSize, textStyle.tiny.fontSize),
    minHeight: compactHeight,
    py: 0,
    px: tighter(2, 1),
    // Wide enough for an account's eight tabs with more room around each.
    '@media (min-width: 1280px)': { px: 2.5 },
    '&:hover': { color: 'text.primary' },
    '&.Mui-selected': { color: 'secondary.main' },
  },
  // A short line between tabs.
  '& .MuiTab-root + .MuiTab-root::before': {
    content: '""',
    position: 'absolute',
    left: 0,
    top: '30%',
    bottom: '30%',
    borderLeft: 1,
    borderColor: 'st.accentLine',
  },
}

/**
 * A tab's count, like a notification: a filled circle with the number in it. Orange when something in
 * the tab needs attention, pale when it's empty. Widens for long numbers.
 */
function CountBadge({ count, warning }: { count: number; warning: boolean }) {
  const colors = warning
    ? { bgcolor: 'warning.main', color: 'background.paper' }
    : count
      ? { bgcolor: 'st.primary', color: 'st.onPrimary' }
      : { bgcolor: 'st.total', color: 'st.soft' }
  return (
    <Box
      component="span"
      sx={{
        ...textStyle.badge,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        minWidth: size.countBadge,
        height: size.countBadge,
        px: 0.5,
        borderRadius: `${radius.pill}px`,
        ...colors,
      }}
    >
      {count}
    </Box>
  )
}

const nameOf = ({ label, count }: PageTab<string>) => (count === undefined ? label : `${label} (${count})`)

/** Tabs that switch what a page shows, e.g. Pending Submission (4) / Submitted (9). */
export function PageTabs<V extends string>({
  label,
  tabs,
  value,
  onChange,
  compact = false,
  panelId,
}: PageTabsProps<V>) {
  return (
    <Tabs
      value={value}
      onChange={(_, v: V) => onChange?.(v)}
      aria-label={label}
      textColor="secondary"
      indicatorColor="secondary"
      variant="scrollable"
      allowScrollButtonsMobile
      sx={{ borderBottom: 1, borderColor: 'divider', ...focusSx, ...(compact && compactSx) }}
    >
      {tabs.map((t) => (
        <Tab
          key={t.value}
          value={t.value}
          {...(t.to !== undefined && { component: RouterLink, to: t.to })}
          {...(panelId && t.value === value && { id: `${panelId}-tab`, 'aria-controls': panelId })}
          aria-label={t.warning ? `${nameOf(t)}, ${t.warning}` : nameOf(t)}
          label={
            <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
              {compact ? t.label : nameOf(t)}
              {compact && t.count !== undefined && (
                <CountBadge count={t.count} warning={Boolean(t.warning)} />
              )}
              {!compact && t.warning && (
                <Box
                  component="span"
                  sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'warning.main' }}
                />
              )}
            </Box>
          }
        />
      ))}
    </Tabs>
  )
}
