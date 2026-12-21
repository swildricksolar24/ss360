import type SvgIcon from '@mui/material/SvgIcon'
import AttachMoney from '@mui/icons-material/AttachMoney'
import BarChartOutlined from '@mui/icons-material/BarChartOutlined'
import BuildOutlined from '@mui/icons-material/BuildOutlined'
import DashboardOutlined from '@mui/icons-material/DashboardOutlined'
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined'
import GroupOutlined from '@mui/icons-material/GroupOutlined'
import HomeOutlined from '@mui/icons-material/HomeOutlined'
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined'
import PersonOutlineOutlined from '@mui/icons-material/PersonOutlineOutlined'

export type SectionId =
  'dashboard' | 'accounts' | 'sites' | 'proposals' | 'orders' | 'sales' | 'reports' | 'resources' | 'users'

export interface Section {
  id: SectionId
  label: string
  path: string
  icon: typeof SvgIcon
}

/**
 * The Dealer's sidebar, in the live portal's order (docs/portal-map.md → Roles). Other roles'
 * sidebars are added when those roles are mapped.
 */
export const sections: Section[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: DashboardOutlined },
  { id: 'accounts', label: 'Accounts', path: '/accounts', icon: PersonOutlineOutlined },
  { id: 'sites', label: 'Sites', path: '/sites', icon: HomeOutlined },
  { id: 'proposals', label: 'Proposals', path: '/proposals', icon: DescriptionOutlined },
  { id: 'orders', label: 'Orders', path: '/orders', icon: Inventory2Outlined },
  { id: 'sales', label: 'Sales', path: '/sales', icon: AttachMoney },
  { id: 'reports', label: 'Reports', path: '/reports', icon: BarChartOutlined },
  { id: 'resources', label: 'Resources', path: '/resources', icon: BuildOutlined },
  { id: 'users', label: 'Users', path: '/users', icon: GroupOutlined },
]
