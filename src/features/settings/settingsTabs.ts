import AdminPanelSettingsOutlined from '@mui/icons-material/AdminPanelSettingsOutlined'
import BusinessOutlined from '@mui/icons-material/BusinessOutlined'
import PaletteOutlined from '@mui/icons-material/PaletteOutlined'
import PeopleOutlined from '@mui/icons-material/PeopleOutlined'
import SolarPowerOutlined from '@mui/icons-material/SolarPowerOutlined'

/** The live portal's tabs, in its order, and the heading each sits under in the Settings menu. */
export const settingsTabs = [
  { value: 'dealer', label: 'Dealer Information', icon: BusinessOutlined, group: 'Business' },
  { value: 'system', label: 'System', icon: SolarPowerOutlined, group: 'Business' },
  { value: 'proposals', label: 'Proposals', icon: PaletteOutlined, group: 'Business' },
  { value: 'roles', label: 'Roles', icon: AdminPanelSettingsOutlined, group: 'People' },
  { value: 'users', label: 'Users', icon: PeopleOutlined, group: 'People' },
] as const

export type SettingsTab = (typeof settingsTabs)[number]['value']

export const isSettingsTab = (tab: string | undefined): tab is SettingsTab =>
  settingsTabs.some((t) => t.value === tab)
