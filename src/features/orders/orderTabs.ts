import type { OrderTab } from '../../lib/paths'
import type { Role } from '../auth/sampleAccounts'

interface Tab {
  value: OrderTab
  label: string
}

/** The live portal's tabs for each role, in its order. Which one opens depends on the link that was used. */
const dealerTabs: Tab[] = [
  { value: 'commission', label: 'Commission' },
  { value: 'overview', label: 'Overview' },
  { value: 'checklist', label: 'Processing Checklist' },
  { value: 'project', label: 'Project Management' },
]
const tabs: Record<Role, Tab[]> = {
  Dealer: dealerTabs,
  // A DRM follows an order the way its dealer does.
  DRM: dealerTabs,
  'Order Processor Admin': [
    { value: 'overview', label: 'Overview' },
    { value: 'proposal', label: 'Proposal' },
    { value: 'checklist', label: 'Processing Checklist' },
    { value: 'accounting', label: 'Accounting' },
    { value: 'project', label: 'Project Management' },
  ],
}

export const orderTabsFor = (role: Role) => tabs[role]

export const isOrderTab = (tab: string | undefined, role: Role): tab is OrderTab =>
  tabs[role].some((t) => t.value === tab)
