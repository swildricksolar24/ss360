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
  /** Its name in the left menu, where it differs from the page's, e.g. "Installer Chat". */
  menuLabel?: string
  path: string
  icon: typeof SvgIcon
}

/** Every section any role has. */
export const sections: Section[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: DashboardOutlined },
  { id: 'chat', label: 'Chat', menuLabel: 'Installer Chat', path: '/chat', icon: ChatOutlined },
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

/** A titled run of items in the left menu, e.g. "Customer": Accounts, Sites, Proposals. */
export interface SectionGroup {
  heading: string
  ids: SectionId[]
}

/** One role's left menu: the icons along the top, then the groups under their headings. */
export interface RoleMenu {
  /** Icons in the row above the logo: Dashboard, and Chat for those with a Chat page. */
  top: SectionId[]
  groups: SectionGroup[]
  /** Menu names for this role only, e.g. the dealer's "Requests" (the office's is live's "Request"). */
  labels?: Partial<Record<SectionId, string>>
}

const tools: SectionGroup = { heading: 'Tools', ids: ['reports', 'resources'] }
const team: SectionGroup = { heading: 'Team', ids: ['users'] }

/**
 * Each role's left menu (docs/design-decisions.md, 2026-12-28). The sections are the live portal's
 * (docs/portal-map.md → Roles), grouped under headings as in House Cue. The office works orders and
 * requests first, so its Pipeline group comes first.
 */
const menus: Record<Role, RoleMenu> = {
  Dealer: {
    top: ['dashboard'],
    groups: [
      { heading: 'Customer', ids: ['accounts', 'sites', 'proposals', 'requests'] },
      { heading: 'Pipeline', ids: ['orders', 'sales'] },
      tools,
      team,
    ],
    labels: { requests: 'Design Requests' },
  },
  'Order Processor Admin': {
    top: ['dashboard', 'chat'],
    groups: [
      { heading: 'Pipeline', ids: ['requests', 'orders', 'sales'] },
      { heading: 'Customer', ids: ['accounts', 'sites', 'proposals'] },
      tools,
      team,
    ],
  },
  DRM: {
    top: ['dashboard', 'chat'],
    groups: [
      { heading: 'Customer', ids: ['accounts', 'sites', 'proposals'] },
      { heading: 'Pipeline', ids: ['orders', 'sales'] },
      tools,
      team,
    ],
  },
}

const section = (id: SectionId) => sections.find((s) => s.id === id)!

/** A role's left menu, with each section filled in. */
export const menuFor = (role: Role) => {
  const { top, groups, labels = {} } = menus[role]
  const named = (id: SectionId) => ({ ...section(id), menuLabel: labels[id] ?? section(id).menuLabel })
  return {
    top: top.map(named),
    groups: groups.map((g) => ({ heading: g.heading, sections: g.ids.map(named) })),
  }
}

/** Every section a role can open, in the menu's order: the top icons, then each group. */
export const sectionsFor = (role: Role): Section[] =>
  [...menus[role].top, ...menus[role].groups.flatMap((g) => g.ids)].map(section)
