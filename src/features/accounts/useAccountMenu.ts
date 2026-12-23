import { useMatch, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useChat } from '../../api/chat'
import type { AccountDetail } from '../../api/types'
import { accountPath } from '../../lib/paths'
import type { Role } from '../auth/sampleAccounts'
import { useRole } from '../auth/signedInUser'
import { unreadMessages } from '../chat/message'
import { recordSite, siteDetail, siteOnScreen } from './accountSites'
import { accountTabsFor, tabFor, type accountTabs, type AccountTab } from './accountTabs'

export interface AccountMenuItem {
  id: AccountTab
  label: string
  icon: (typeof accountTabs)[number]['icon']
  to: string
  /**
   * Not there until the account has loaded, and never for Details. Chats counts unread messages, and
   * only when there are some.
   */
  count?: number
  /** Why the item needs attention, e.g. "needs changes". */
  warning?: string
  current: boolean
}

/**
 * The account menu's items. Proposals, orders and unread messages are counted for the site on screen,
 * and every link keeps that site. Without `whole`, the account is still loading.
 */
export function accountMenuItems(
  accountNumber: string,
  tab: AccountTab,
  whole?: AccountDetail,
  site?: string | null,
  unread = 0,
  role: Role = 'Dealer',
): AccountMenuItem[] {
  const siteNumber = whole && siteOnScreen(whole, site)
  const detail = whole && siteDetail(whole, siteNumber ?? '')
  const several = (whole?.sites.length ?? 0) > 1
  const needChanges = detail?.orders.some((o) => o.orderStatus === 'Attention Required')
  const counted = (id: AccountTab) =>
    id === 'details' ? undefined : id === 'chats' ? unread || undefined : detail?.[id].length
  const warnings: Partial<Record<AccountTab, string | false>> = {
    orders: needChanges && 'needs changes',
    chats: unread > 0 && (unread === 1 ? 'unread message' : 'unread messages'),
  }
  return accountTabsFor(role).map(({ id, label, icon }) => ({
    id,
    label,
    icon,
    to: accountPath(accountNumber, id, several ? siteNumber : undefined),
    count: counted(id),
    warning: warnings[id] || undefined,
    current: id === tab,
  }))
}

/**
 * The menu for the account in the address, on its own pages and its proposals' and orders'. Undefined
 * on every other page, the proposal form included, and for an account that can't be loaded. Asks for the same data as the page, so it's only loaded once.
 */
export function useAccountMenu(): AccountMenuItem[] | undefined {
  const page = useMatch('/accounts/:accountNumber/:tab')
  const order = useMatch('/accounts/:accountNumber/orders/:proposalNumber/*')
  const opened = useMatch('/accounts/:accountNumber/proposals/:proposalNumber')
  const proposal = opened?.params.proposalNumber === 'new' ? null : opened
  const record = order ?? proposal
  const [params] = useSearchParams()
  const role = useRole()
  const accountNumber = (record ?? page)?.params.accountNumber ?? ''
  const tab = order ? 'orders' : proposal ? 'proposals' : tabFor(page?.params.tab)
  const { data, isError } = useAccount(accountNumber)
  const site = record ? data && recordSite(data, record.params.proposalNumber ?? '') : params.get('site')
  const chat = useChat(false, data && tab && role === 'Dealer' ? siteOnScreen(data, site) : '').data
  if (!accountNumber || !tab || (isError && !data)) return undefined
  return accountMenuItems(accountNumber, tab, data, site, chat && unreadMessages(chat).length, role)
}
