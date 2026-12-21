/** The account page's sections, top to bottom. Each one has its own address (/accounts/:n/:section). */
export const accountSections = [
  { id: 'overview', label: 'Where it stands' },
  { id: 'proposals', label: 'Proposals' },
  { id: 'orders', label: 'Orders' },
  { id: 'details', label: 'Site and utility' },
  { id: 'notes', label: 'Files and notes' },
  { id: 'activity', label: 'Activity' },
  { id: 'people', label: 'Contacts and referrals' },
] as const
export type AccountSection = (typeof accountSections)[number]['id']

/** The old tab addresses (from the live portal's tabs), so existing links land in the right section. */
const aliases: Record<string, AccountSection> = { files: 'notes', contacts: 'people', referrals: 'people' }

/** The section an address segment points to, or undefined when it names none. */
export function sectionFor(segment: string | undefined): AccountSection | undefined {
  if (!segment) return undefined
  return accountSections.find((s) => s.id === segment)?.id ?? aliases[segment]
}
