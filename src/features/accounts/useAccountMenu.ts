import Add from '@mui/icons-material/Add'
import PersonOutlineOutlined from '@mui/icons-material/PersonOutlineOutlined'
import { createElement } from 'react'
import { useMatch, useNavigate, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useChat } from '../../api/chat'
import type { AccountDetail } from '../../api/types'
import type { SectionMenu } from '../../layout/SectionNav'
import { accountPath, newProposalPath } from '../../lib/paths'
import type { Role } from '../auth/sampleAccounts'
import { useRole } from '../auth/signedInUser'
import { unreadMessages } from '../chat/message'
import { recordSite, siteDetail, siteNeedsYou, siteOnScreen } from './accountSites'
import { accountTabsFor, tabFor, type accountTabs, type AccountTab } from './accountTabs'
import { SitePicker } from './SitePicker'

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

/** The pages about the site on screen. The rest cover the whole account. */
const sitePages: AccountTab[] = ['proposals', 'orders', 'chats']

/**
 * The menu for the account in the address, on its own pages and its proposals' and orders'. Undefined
 * on every other page, the proposal form included, and for an account that can't be loaded. Asks for
 * the same data as the page, so it's only loaded once.
 */
export function useAccountMenu(): SectionMenu | undefined {
  const page = useMatch('/accounts/:accountNumber/:tab')
  const order = useMatch('/accounts/:accountNumber/orders/:proposalNumber/*')
  const opened = useMatch('/accounts/:accountNumber/proposals/:proposalNumber')
  const proposal = opened?.params.proposalNumber === 'new' ? null : opened
  const record = order ?? proposal
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const role = useRole()
  const accountNumber = (record ?? page)?.params.accountNumber ?? ''
  const tab = order ? 'orders' : proposal ? 'proposals' : tabFor(page?.params.tab)
  const { data, isError } = useAccount(accountNumber)
  const site = record ? data && recordSite(data, record.params.proposalNumber ?? '') : params.get('site')
  const siteNumber = data ? siteOnScreen(data, site) : ''
  const chat = useChat(false, tab && role === 'Dealer' ? siteNumber : '').data
  if (!accountNumber || !tab || (isError && !data)) return undefined
  const items = accountMenuItems(accountNumber, tab, data, site, chat && unreadMessages(chat).length, role)
  return {
    label: 'Account',
    title: data?.account.name ?? accountNumber,
    subtitle: data && `Account ${accountNumber}`,
    icon: PersonOutlineOutlined,
    back: { label: 'All Accounts', to: '/accounts' },
    extra:
      data &&
      siteNumber &&
      createElement(SitePicker, {
        compact: true,
        sites: data.sites,
        picked: siteNumber,
        onPick: (next: string) =>
          // Leaving a proposal or order for another site can be undone with Back.
          void navigate(accountPath(accountNumber, tab, next), { replace: !record }),
        needsYou: (one: string) => siteNeedsYou(data, one),
      }),
    groups: [
      { items: items.filter((i) => i.id === 'details') },
      { heading: 'This site', items: items.filter((i) => sitePages.includes(i.id)) },
      {
        heading: 'Whole account',
        items: items.filter((i) => i.id !== 'details' && !sitePages.includes(i.id)),
      },
    ],
    // A proposal is for a site, so an account without one can't have a proposal yet.
    action: {
      label: 'Add Proposal',
      icon: Add,
      to: siteNumber ? newProposalPath(accountNumber, siteNumber) : undefined,
    },
  }
}
