import type SvgIcon from '@mui/material/SvgIcon'
import AttachMoney from '@mui/icons-material/AttachMoney'
import BarChartOutlined from '@mui/icons-material/BarChartOutlined'
import AssignmentOutlined from '@mui/icons-material/AssignmentOutlined'
import BuildOutlined from '@mui/icons-material/BuildOutlined'
import ChatOutlined from '@mui/icons-material/ChatOutlined'
import DashboardOutlined from '@mui/icons-material/DashboardOutlined'
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined'
import GroupOutlined from '@mui/icons-material/GroupOutlined'
import HomeOutlined from '@mui/icons-material/HomeOutlined'
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined'
import PersonOutlineOutlined from '@mui/icons-material/PersonOutlineOutlined'
import type { Role } from '../features/auth/sampleAccounts'

export type SectionId =
  | 'dashboard'
  | 'chat'
  | 'requests'
  | 'accounts'
  | 'sites'
  | 'proposals'
  | 'orders'
  | 'sales'
  | 'reports'
  | 'resources'
  | 'users'

export interface Section {
  id: SectionId
  label: string
  path: string
  icon: typeof SvgIcon
}

/** Every section any role has. */
export const sections: Section[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: DashboardOutlined },
  { id: 'chat', label: 'Chat', path: '/chat', icon: ChatOutlined },
  { id: 'requests', label: 'Request', path: '/requests', icon: AssignmentOutlined },
  { id: 'accounts', label: 'Accounts', path: '/accounts', icon: PersonOutlineOutlined },
  { id: 'sites', label: 'Sites', path: '/sites', icon: HomeOutlined },
  { id: 'proposals', label: 'Proposals', path: '/proposals', icon: DescriptionOutlined },
  { id: 'orders', label: 'Orders', path: '/orders', icon: Inventory2Outlined },
  { id: 'sales', label: 'Sales', path: '/sales', icon: AttachMoney },
  { id: 'reports', label: 'Reports', path: '/reports', icon: BarChartOutlined },
  { id: 'resources', label: 'Resources', path: '/resources', icon: BuildOutlined },
  { id: 'users', label: 'Users', path: '/users', icon: GroupOutlined },
]

/** Each role's sidebar, in the live portal's order (docs/portal-map.md → Roles). */
const sidebars: Record<Role, SectionId[]> = {
  Dealer: ['dashboard', 'accounts', 'sites', 'proposals', 'orders', 'sales', 'reports', 'resources', 'users'],
  'Order Processor Admin': [
    'dashboard',
    'chat',
    'requests',
    'orders',
    'accounts',
    'sites',
    'proposals',
    'sales',
    'reports',
    'resources',
    'users',
  ],
  DRM: [
    'dashboard',
    'chat',
    'accounts',
    'sites',
    'proposals',
    'orders',
    'sales',
    'reports',
    'resources',
    'users',
  ],
}

export const sectionsFor = (role: Role): Section[] =>
  sidebars[role].map((id) => sections.find((s) => s.id === id)!)
