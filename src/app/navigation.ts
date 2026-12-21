import type SvgIcon from '@mui/material/SvgIcon'
import AssignmentOutlined from '@mui/icons-material/AssignmentOutlined'
import AttachMoney from '@mui/icons-material/AttachMoney'
import BarChartOutlined from '@mui/icons-material/BarChartOutlined'
import BuildOutlined from '@mui/icons-material/BuildOutlined'
import ChatBubbleOutlineOutlined from '@mui/icons-material/ChatBubbleOutlineOutlined'
import DashboardOutlined from '@mui/icons-material/DashboardOutlined'
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined'
import GroupOutlined from '@mui/icons-material/GroupOutlined'
import HomeOutlined from '@mui/icons-material/HomeOutlined'
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined'
import PersonOutlineOutlined from '@mui/icons-material/PersonOutlineOutlined'

export type SectionId =
  | 'dashboard'
  | 'chat'
  | 'requests'
  | 'orders'
  | 'accounts'
  | 'sites'
  | 'proposals'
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

/** Sidebar sections, in the order the live portal shows them. */
export const sections: Section[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: DashboardOutlined },
  { id: 'chat', label: 'Chat', path: '/chat', icon: ChatBubbleOutlineOutlined },
  { id: 'requests', label: 'Requests', path: '/requests', icon: AssignmentOutlined },
  { id: 'orders', label: 'Orders', path: '/orders', icon: Inventory2Outlined },
  { id: 'accounts', label: 'Accounts', path: '/accounts', icon: PersonOutlineOutlined },
  { id: 'sites', label: 'Sites', path: '/sites', icon: HomeOutlined },
  { id: 'proposals', label: 'Proposals', path: '/proposals', icon: DescriptionOutlined },
  { id: 'sales', label: 'Sales', path: '/sales', icon: AttachMoney },
  { id: 'reports', label: 'Reports', path: '/reports', icon: BarChartOutlined },
  { id: 'resources', label: 'Resources', path: '/resources', icon: BuildOutlined },
  { id: 'users', label: 'Users', path: '/users', icon: GroupOutlined },
]
