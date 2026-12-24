import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import { useMatch } from 'react-router'
import type { SectionMenu } from '../../layout/SectionNav'
import { useRole } from '../auth/signedInUser'
import { isSettingsTab, settingsTabs } from './settingsTabs'

/** Settings' own menu, on its pages. A DRM has no Settings. */
export function useSettingsMenu(): SectionMenu | undefined {
  const tab = useMatch('/settings/:tab')?.params.tab
  const role = useRole()
  if (!isSettingsTab(tab) || role === 'DRM') return undefined
  return {
    label: 'Settings',
    title: 'Settings',
    icon: SettingsOutlined,
    groups: ['Business', 'People'].map((heading) => ({
      heading,
      items: settingsTabs
        .filter((t) => t.group === heading)
        .map(({ value, label, icon }) => ({
          id: value,
          label,
          icon,
          to: `/settings/${value}`,
          current: value === tab,
        })),
    })),
  }
}
