/** The live portal's tabs, in its order. */
export const settingsTabs = [
  { value: 'dealer', label: 'Dealer Information' },
  { value: 'system', label: 'System' },
  { value: 'proposals', label: 'Proposals' },
  { value: 'roles', label: 'Roles' },
  { value: 'users', label: 'Users' },
] as const

export type SettingsTab = (typeof settingsTabs)[number]['value']

export const isSettingsTab = (tab: string | undefined): tab is SettingsTab =>
  settingsTabs.some((t) => t.value === tab)
