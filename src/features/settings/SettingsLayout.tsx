import Box from '@mui/material/Box'
import { use, useEffect, useRef, type ReactNode } from 'react'
import { PageHeader, PageTabs } from '../../components/data'
import { SectionMenuContext } from '../../layout/menus'
import { settingsTabs, type SettingsTab } from './settingsTabs'

export interface SettingsLayoutProps {
  tab: SettingsTab
  onTab: (tab: SettingsTab) => void
  /** A button beside the title, for the tabs that are lists. */
  actions?: ReactNode
  children: ReactNode
}

/** The Settings page's title, around whichever tab is open. Its menu switches tabs; without one, on phones, there are tabs. */
export function SettingsLayout({ tab, onTab, actions, children }: SettingsLayoutProps) {
  const root = useRef<HTMLDivElement>(null)
  const menu = use(SectionMenuContext)
  // The page area keeps its scroll position between pages, so each tab starts from the top.
  useEffect(() => {
    root.current?.closest('main')?.scrollTo?.(0, 0)
  }, [tab])
  return (
    <Box ref={root} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box
        sx={{ width: '100%', maxWidth: 'lg', mx: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        <PageHeader title="Settings" actions={actions} />
        {menu === 'none' && (
          <PageTabs
            label="Settings"
            tabs={settingsTabs.map(({ value, label }) => ({ value, label }))}
            value={tab}
            onChange={onTab}
          />
        )}
      </Box>
      {children}
    </Box>
  )
}
