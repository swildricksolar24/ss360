import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'

export interface PageTab<V extends string> {
  value: V
  label: string
  /** Shown as "Label (n)", like the live portal. */
  count?: number
}

/** Tabs that switch what a page's table shows, e.g. Pending Submission (4) / Submitted (9). */
export function PageTabs<V extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string
  tabs: PageTab<V>[]
  value: V
  onChange: (value: V) => void
}) {
  return (
    <Tabs
      value={value}
      onChange={(_, v: V) => onChange(v)}
      aria-label={label}
      textColor="secondary"
      indicatorColor="secondary"
      variant="scrollable"
      allowScrollButtonsMobile
      sx={{ borderBottom: 1, borderColor: 'divider' }}
    >
      {tabs.map((t) => (
        <Tab
          key={t.value}
          value={t.value}
          label={t.count === undefined ? t.label : `${t.label} (${t.count})`}
        />
      ))}
    </Tabs>
  )
}
