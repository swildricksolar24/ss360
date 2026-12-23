import type { OrderTab } from '../../lib/paths'

/** The live portal's four tabs, in its order. Which one opens depends on the link that was used. */
export const orderTabs: { value: OrderTab; label: string }[] = [
  { value: 'commission', label: 'Commission' },
  { value: 'overview', label: 'Overview' },
  { value: 'checklist', label: 'Processing Checklist' },
  { value: 'project', label: 'Project Management' },
]

export const isOrderTab = (tab: string | undefined): tab is OrderTab => orderTabs.some((t) => t.value === tab)
