import type { Permission, RolePermissions } from '../../api/types'

export interface Feature {
  id: string
  label: string
}
export interface Area {
  label: string
  /** An area with one feature is a single row on the form. */
  features: Feature[]
}

/** The live portal's areas and features, in its order. */
export const areas: Area[] = [
  { label: 'Dashboard', features: [{ id: 'dashboard', label: 'Dashboard' }] },
  {
    label: 'Accounts',
    features: [
      { id: 'accounts.list', label: 'Account List' },
      { id: 'accounts.chats', label: 'Chats' },
      { id: 'accounts.proposals', label: 'Proposals' },
      { id: 'accounts.orders', label: 'Sales Order' },
      { id: 'accounts.files', label: 'Files' },
      { id: 'accounts.notes', label: 'Notes' },
      { id: 'accounts.activity', label: 'Activity Log' },
      { id: 'accounts.contacts', label: 'Contacts' },
      { id: 'accounts.referral', label: 'Referral' },
      { id: 'accounts.lead', label: 'Lead' },
    ],
  },
  { label: 'Sites', features: [{ id: 'sites', label: 'Site List' }] },
  { label: 'Proposals', features: [{ id: 'proposals', label: 'Proposals' }] },
  { label: 'Orders', features: [{ id: 'orders', label: 'Order List' }] },
  { label: 'Sales', features: [{ id: 'sales', label: 'Sales' }] },
  { label: 'Reports', features: [{ id: 'reports', label: 'Reports List' }] },
  { label: 'Resources', features: [{ id: 'resources', label: 'Resources' }] },
  {
    label: 'Settings',
    features: [
      { id: 'settings.markup', label: 'Markup' },
      { id: 'settings.role', label: 'Role' },
      { id: 'settings.userDefault', label: 'User Default' },
      { id: 'settings.proposals', label: 'Proposal settings' },
      { id: 'settings.notification', label: 'Notification' },
      { id: 'settings.emailSignature', label: 'Email Signature' },
      { id: 'settings.smtp', label: 'Config SMTP' },
    ],
  },
]

const actions: Permission[] = ['read', 'write', 'delete']
/** Everyone can see the dashboard, as on the live portal. */
const alwaysRead = 'dashboard'

const allowed = (permissions: RolePermissions, id: string) => permissions[id] ?? []

/** What a new role starts with on the live portal: everything, except that reports are read-only. */
export const newRolePermissions: RolePermissions = Object.fromEntries(
  areas.flatMap((a) => a.features).map((f) => [f.id, f.id === 'reports' ? ['read'] : actions]),
)

/** One feature's permissions after a change. Writing and deleting need reading, so they bring it along. */
function changed(now: Permission[], action: Permission | 'all', on: boolean): Permission[] {
  if (action === 'all') return on ? actions : []
  const next = new Set(now)
  if (on) next.add(action).add('read')
  else if (action !== 'read' || now.every((a) => a === 'read')) next.delete(action)
  return actions.filter((a) => next.has(a))
}

/** Allows something, or stops allowing it, for each feature named. */
export function setPermission(
  permissions: RolePermissions,
  ids: string[],
  action: Permission | 'all',
  on: boolean,
): RolePermissions {
  const next = { ...permissions }
  for (const id of ids) {
    const after = changed(allowed(permissions, id), action, on)
    next[id] = id === alwaysRead && !after.includes('read') ? ['read'] : after
  }
  return next
}

/** An area is in the side menu once anything in it can be read. */
export const inMenu = (permissions: RolePermissions, area: Area) =>
  area.features.some((f) => allowed(permissions, f.id).includes('read'))

/** Putting an area in the menu lets its first feature be read. Taking it out stops everything in it. */
export const setInMenu = (permissions: RolePermissions, area: Area, on: boolean): RolePermissions =>
  on
    ? setPermission(permissions, [area.features[0].id], 'read', true)
    : setPermission(
        permissions,
        area.features.map((f) => f.id),
        'all',
        false,
      )

export const isAlwaysInMenu = (area: Area) => area.features.some((f) => f.id === alwaysRead)

export interface BoxState {
  checked: boolean
  /** Some of an area's features have it, not all. */
  some: boolean
  /** Reading can't be turned off while writing or deleting is on. */
  locked: boolean
}

/** How a checkbox looks for one feature, or for all of an area's features together. */
export function boxState(permissions: RolePermissions, ids: string[], action: Permission | 'all'): BoxState {
  const each = ids.map((id) => allowed(permissions, id))
  const has = each.filter((a) => (action === 'all' ? a.length === actions.length : a.includes(action)))
  const checked = has.length === ids.length
  return {
    checked,
    some: !checked && (action === 'all' ? each.some((a) => a.length > 0) : has.length > 0),
    locked: action === 'read' && checked && ids.every((id, i) => id === alwaysRead || each[i].length > 1),
  }
}

export const samePermissions = (a: RolePermissions, b: RolePermissions) =>
  areas.every((area) =>
    area.features.every((f) =>
      actions.every((x) => allowed(a, f.id).includes(x) === allowed(b, f.id).includes(x)),
    ),
  )
