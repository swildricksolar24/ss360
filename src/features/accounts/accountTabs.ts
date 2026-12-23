import ContactsOutlined from '@mui/icons-material/ContactsOutlined'
import FolderOutlined from '@mui/icons-material/FolderOutlined'
import ForumOutlined from '@mui/icons-material/ForumOutlined'
import HandshakeOutlined from '@mui/icons-material/HandshakeOutlined'
import History from '@mui/icons-material/History'
import InfoOutlined from '@mui/icons-material/InfoOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import RequestQuoteOutlined from '@mui/icons-material/RequestQuoteOutlined'
import StickyNote2Outlined from '@mui/icons-material/StickyNote2Outlined'
import type { Role } from '../auth/sampleAccounts'

/**
 * The live portal's nine account tabs, here the items of the account's own menu. Each has its own
 * address (/accounts/:n/:tab). None shares an icon with the main menu.
 */
export const accountTabs = [
  { id: 'details', label: 'Details', icon: InfoOutlined },
  { id: 'proposals', label: 'Proposals', icon: RequestQuoteOutlined },
  { id: 'orders', label: 'Orders', icon: ReceiptLongOutlined },
  { id: 'chats', label: 'Chats', icon: ForumOutlined },
  { id: 'files', label: 'Files', icon: FolderOutlined },
  { id: 'notes', label: 'Notes', icon: StickyNote2Outlined },
  { id: 'activity', label: 'Activity Log', icon: History },
  { id: 'contacts', label: 'Contacts', icon: ContactsOutlined },
  { id: 'referrals', label: 'Referrals', icon: HandshakeOutlined },
] as const
export type AccountTab = (typeof accountTabs)[number]['id']

/** The office and the DRM have a Chat page instead of a chat in each account. */
export const accountTabsFor = (role: Role) =>
  role === 'Dealer' ? accountTabs : accountTabs.filter((t) => t.id !== 'chats')

/** Addresses from when the account was one long page, so existing links still land somewhere useful. */
const aliases: Record<string, AccountTab> = { overview: 'details', people: 'contacts', chat: 'chats' }

/** The tab an address segment points to, or undefined when it names none. */
export function tabFor(segment: string | undefined): AccountTab | undefined {
  if (!segment) return undefined
  return accountTabs.find((t) => t.id === segment)?.id ?? aliases[segment]
}
