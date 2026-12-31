import Box from '@mui/material/Box'
import { useEffect, useRef, type ReactNode } from 'react'
import { PageHeader, PageTabs } from '../../components/data'
import { settingsTabs, type SettingsTab } from './settingsTabs'

export interface SettingsLayoutProps {
  tab: SettingsTab
  onTab: (tab: SettingsTab) => void
  /** A button beside the title, for the tabs that are lists. */
  actions?: ReactNode
  children: ReactNode
}

/** The Settings page's title and tabs, around whichever tab is open. */
export function SettingsLayout({ tab, onTab, actions, children }: SettingsLayoutProps) {
  const root = useRef<HTMLDivElement>(null)
  // The page area keeps its scroll position between pages, so each tab starts from the top.
  useEffect(() => {
    root.current?.closest('main')?.scrollTo?.(0, 0)
  }, [tab])
  return (
    <Box ref={root} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box
        sx={{ width: '100%', maxWidth: 'lg', mx: 'auto', display: 'flex', flexDirection: 'column', gap: 1.5 }}
      >
        <PageHeader title="Settings" actions={actions} />
        <PageTabs label="Settings" tabs={[...settingsTabs]} value={tab} onChange={onTab} />
      </Box>
      {children}
    </Box>
  )
}
