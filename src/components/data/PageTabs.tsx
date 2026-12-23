import Box from '@mui/material/Box'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'

export interface PageTab<V extends string> {
  value: V
  label: string
  /** Shown as "Label (n)", like the live portal. */
  count?: number
  /** Puts an orange dot on the tab. The text says why, for screen readers. */
  warning?: string
}

export interface PageTabsProps<V extends string> {
  label: string
  tabs: PageTab<V>[]
  value: V
  onChange: (value: V) => void
  /** Less space around each tab, for tabs inside a card. */
  compact?: boolean
}

/** Inside the tab, because the strip clips anything outside it. */
const focusSx = {
  '& .MuiTab-root.Mui-focusVisible': {
    outline: 3,
    outlineStyle: 'solid',
    outlineColor: 'st.focus',
    outlineOffset: -3,
  },
}

const compactSx = { '& .MuiTab-root': { minWidth: 0, px: 1 } }

const nameOf = ({ label, count }: PageTab<string>) => (count === undefined ? label : `${label} (${count})`)

/** Tabs that switch what a page shows, e.g. Pending Submission (4) / Submitted (9). */
export function PageTabs<V extends string>({ label, tabs, value, onChange, compact }: PageTabsProps<V>) {
  return (
    <Tabs
      value={value}
      onChange={(_, v: V) => onChange(v)}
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
          aria-label={t.warning ? `${nameOf(t)}, ${t.warning}` : nameOf(t)}
          label={
            <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
              {nameOf(t)}
              {t.warning && (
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
