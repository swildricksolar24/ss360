/** The account page's tabs, as on the live portal. Each has its own address (/accounts/:n/:tab). */
export const accountTabs = [
  { id: 'details', label: 'Details' },
  { id: 'proposals', label: 'Proposals' },
  { id: 'orders', label: 'Orders' },
  { id: 'files', label: 'Files' },
  { id: 'notes', label: 'Notes' },
  { id: 'activity', label: 'Activity Log' },
  { id: 'contacts', label: 'Contacts' },
  { id: 'referrals', label: 'Referrals' },
] as const
export type AccountTab = (typeof accountTabs)[number]['id']

/** Addresses from when the account was one long page, so existing links still land somewhere useful. */
const aliases: Record<string, AccountTab> = { overview: 'details', people: 'contacts' }

/** The tab an address segment points to, or undefined when it names none. */
export function tabFor(segment: string | undefined): AccountTab | undefined {
  if (!segment) return undefined
  return accountTabs.find((t) => t.id === segment)?.id ?? aliases[segment]
}
