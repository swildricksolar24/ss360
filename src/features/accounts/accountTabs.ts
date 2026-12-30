import ArchitectureOutlined from '@mui/icons-material/ArchitectureOutlined'
import ContactsOutlined from '@mui/icons-material/ContactsOutlined'
import FolderOutlined from '@mui/icons-material/FolderOutlined'
import FormatListBulleted from '@mui/icons-material/FormatListBulleted'
import HandshakeOutlined from '@mui/icons-material/HandshakeOutlined'
import History from '@mui/icons-material/History'
import InfoOutlined from '@mui/icons-material/InfoOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import RequestQuoteOutlined from '@mui/icons-material/RequestQuoteOutlined'
import StickyNote2Outlined from '@mui/icons-material/StickyNote2Outlined'
import type { Role } from '../auth/sampleAccounts'

/** The account menu's two parts: the site on screen, and the people on the whole account. */
export type AccountMenuSection = 'site' | 'account'

/**
 * The account's addresses (/accounts/:n/:tab). List is a page of every site, on an account with
 * more than one, and Activity Log a page of everything done on the site. Every other one is the same
 * single page, scrolled to that part: Details to the top, the rest to their tables. Contacts and
 * referrals are the account's; everything else is the site's.
 */
export const accountTabs = [
  { id: 'activity', label: 'Activity Log', icon: History, section: 'site' },
  { id: 'sites', label: 'Site List', icon: FormatListBulleted, section: 'site' },
  { id: 'details', label: 'Details', icon: InfoOutlined, section: 'site' },
  { id: 'proposals', label: 'Proposals', icon: RequestQuoteOutlined, section: 'site' },
  { id: 'design-requests', label: 'Design Requests', icon: ArchitectureOutlined, section: 'site' },
  { id: 'orders', label: 'Orders', icon: ReceiptLongOutlined, section: 'site' },
  { id: 'files', label: 'Files', icon: FolderOutlined, section: 'site' },
  { id: 'notes', label: 'Notes', icon: StickyNote2Outlined, section: 'site' },
  { id: 'contacts', label: 'Contacts', icon: ContactsOutlined, section: 'account' },
  { id: 'referrals', label: 'Referrals', icon: HandshakeOutlined, section: 'account' },
] as const satisfies readonly { id: string; label: string; icon: unknown; section: AccountMenuSection }[]
export type AccountTab = (typeof accountTabs)[number]['id']

/** The tables on the single page, in order. */
export type AccountTableTab = Exclude<AccountTab, 'sites' | 'details' | 'activity'>
export const accountTableTabs = accountTabs.filter(
  (t): t is Extract<(typeof accountTabs)[number], { id: AccountTableTab }> =>
    t.id !== 'sites' && t.id !== 'details' && t.id !== 'activity',
)

/** Where a table sits on the single page, for the account menu to scroll to. */
export const tableAnchor = (tab: AccountTableTab) => `account-${tab}`

/** List is only there when the account has more than one site. Every role sees the same parts. */
export const accountTabsFor = (_role: Role, several = false) =>
  accountTabs.filter((t) => several || t.id !== 'sites')

/**
 * Addresses from before, so existing links still land somewhere useful. Chats was taken out of the
 * account; its address opens the page at the top.
 */
const aliases: Record<string, AccountTab> = {
  'activity-log': 'activity',
  overview: 'details',
  people: 'contacts',
  chat: 'details',
  chats: 'details',
}

/** The tab an address segment points to, or undefined when it names none. */
export function tabFor(segment: string | undefined): AccountTab | undefined {
  if (!segment) return undefined
  return accountTabs.find((t) => t.id === segment)?.id ?? aliases[segment]
}
