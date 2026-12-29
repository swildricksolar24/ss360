import type { SvgIconComponent } from '@mui/icons-material'
import BoltOutlined from '@mui/icons-material/BoltOutlined'
import DrawOutlined from '@mui/icons-material/DrawOutlined'
import ElectricalServicesOutlined from '@mui/icons-material/ElectricalServicesOutlined'
import FormatListBulleted from '@mui/icons-material/FormatListBulleted'
import History from '@mui/icons-material/History'
import HistoryEduOutlined from '@mui/icons-material/HistoryEduOutlined'
import HomeOutlined from '@mui/icons-material/HomeOutlined'
import { useMatch, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useProjectDetails } from '../../api/sites'
import type { AccountDetail, ProjectDetails, Site } from '../../api/types'
import { accountPath } from '../../lib/paths'
import type { Role } from '../auth/sampleAccounts'
import { useRole } from '../auth/signedInUser'
import { recordSite, siteDetail, siteNeedsYou, siteOnScreen } from './accountSites'
import {
  accountTableTabs,
  tabFor,
  tableAnchor,
  type AccountMenuSection,
  type AccountTab,
} from './accountTabs'
import {
  detailSectionAnchor,
  detailSections,
  sectionFill,
  type DetailSectionId,
  type SectionFill,
} from './detailSections'

/** The Details cards' icons in the menu. */
const cardIcons: Record<DetailSectionId, SvgIconComponent> = {
  address: HomeOutlined,
  utility: BoltOutlined,
  service: ElectricalServicesOutlined,
  installationAgreement: DrawOutlined,
  utilityPacket: HistoryEduOutlined,
}

export interface AccountMenuItem {
  id: string
  label: string
  icon: SvgIconComponent
  /** Site: about the site on screen. Account: the whole account's. */
  section: AccountMenuSection
  /** Where it goes from another page: the single page at this part, or List. */
  to: string
  /** Its part of the single page, which the menu scrolls to there. List has none: it is a page. */
  anchor?: string
  /**
   * Not there until the account has loaded. Tables count their rows (proposals and orders for the
   * site on screen), and List counts the sites.
   */
  count?: number
  /** How filled in it is: the Details cards. Not there until loaded. */
  fill?: SectionFill
  /** For the fill: "3 of 8". */
  fillNote?: string
  /** Why the item needs attention, e.g. "needs changes". */
  warning?: string
  /** The page it opens is the one on screen (List, Activity Log, or a proposal or order). */
  current: boolean
  /** A line after it, setting it apart from the items below. */
  dividerAfter?: boolean
}

/** The site on screen in the account menu, and the way to switch to another or add one. */
export interface AccountSiteSwitch {
  accountNumber: string
  /** Every site on the account. */
  sites: Site[]
  /** The site on screen. */
  current: string
  /** Where each site's link goes: the same page for that site. */
  pathFor: (siteNumber: string) => string
  /** The list of every site, on accounts with more than one. */
  listPath?: string
  /** Marks a site with an order that was sent back. */
  needsYou: (siteNumber: string) => boolean
  /** A DRM can't add sites. */
  canAdd: boolean
  /** Nor delete them. */
  canDelete: boolean
}

export interface AccountMenuData {
  items: AccountMenuItem[]
  /** Not there until the account has loaded, or when it has no sites. */
  site?: AccountSiteSwitch
  /** The single page is on screen, so items scroll to their part of it instead of leaving. */
  onePage: boolean
}

const filledNote = (filled: number, total: number) => `${filled} of ${total}`

/**
 * The account menu's items. Site: Activity Log and List (with several sites), a line, the Details
 * cards, then the tables;
 * Account: contacts and referrals. Proposals and orders are counted for the site on screen, and every
 * link keeps that site. Without `whole`, the account is still loading; without `details`, the site's
 * details are.
 */
export function accountMenuItems(
  accountNumber: string,
  tab: AccountTab,
  whole?: AccountDetail,
  site?: string | null,
  details?: ProjectDetails,
  record = false,
): AccountMenuItem[] {
  const siteNumber = whole && siteOnScreen(whole, site)
  const detail = whole && siteDetail(whole, siteNumber ?? '')
  const shown = detail?.sites[0]
  const several = (whole?.sites.length ?? 0) > 1
  const keep = several ? siteNumber : undefined
  const needChanges = detail?.orders.some((o) => o.orderStatus === 'Attention Required')
  // Activity Log, then List on an account with several sites; a line sets them apart from the rest.
  const pages: AccountMenuItem[] = [
    {
      id: 'activity',
      label: 'Activity Log',
      icon: History,
      section: 'site',
      to: accountPath(accountNumber, 'activity', keep),
      current: tab === 'activity',
      dividerAfter: !several,
    },
    ...(several
      ? [
          {
            id: 'sites',
            label: 'Site List',
            icon: FormatListBulleted,
            section: 'site',
            to: accountPath(accountNumber, 'sites', keep),
            // Which other sites need the dealer shows in the site switch, not here.
            count: whole?.sites.length,
            current: tab === 'sites',
            dividerAfter: true,
          } satisfies AccountMenuItem,
        ]
      : []),
  ]
  // An account with no sites yet has no Details cards.
  const cards: AccountMenuItem[] =
    whole && !shown
      ? []
      : detailSections.map(({ id, title }) => {
          const fill = details && shown ? sectionFill(id, details, shown) : undefined
          return {
            id,
            label: title,
            icon: cardIcons[id],
            section: 'site',
            to: `${accountPath(accountNumber, 'details', keep)}#${detailSectionAnchor(id)}`,
            anchor: detailSectionAnchor(id),
            fill: fill?.fill,
            fillNote: fill && filledNote(fill.filled, fill.total),
            current: false,
          }
        })
  const tables: AccountMenuItem[] = accountTableTabs.map(({ id, label, icon, section }) => {
    const count = detail?.[id].length
    return {
      id,
      label,
      icon,
      section,
      to: accountPath(accountNumber, id, keep),
      anchor: tableAnchor(id),
      count,
      warning: id === 'orders' && needChanges ? 'needs changes' : undefined,
      current: record && id === tab,
    }
  })
  return [...pages, ...cards, ...tables]
}

/** The site switch at the top of the menu's Site part. Undefined while loading or with no sites. */
export function accountSiteSwitch(
  accountNumber: string,
  whole: AccountDetail | undefined,
  site: string | null | undefined,
  role: Role = 'Dealer',
): AccountSiteSwitch | undefined {
  if (!whole || whole.sites.length === 0) return undefined
  const several = whole.sites.length > 1
  return {
    accountNumber,
    sites: whole.sites,
    current: siteOnScreen(whole, site),
    // Another site always opens at its Address, at the top of the single page.
    pathFor: (siteNumber) => accountPath(accountNumber, 'details', several ? siteNumber : undefined),
    listPath: several ? accountPath(accountNumber, 'sites', siteOnScreen(whole, site)) : undefined,
    needsYou: (siteNumber) => siteNeedsYou(whole, siteNumber),
    canAdd: role !== 'DRM',
    canDelete: role !== 'DRM',
  }
}

/**
 * The menu for the account in the address, on its own pages and its proposals' and orders'. Undefined
 * on every other page, the proposal form included, and for an account that can't be loaded. Asks for
 * the same data as the page, so it's only loaded once.
 */
export function useAccountMenu(): AccountMenuData | undefined {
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
  const shownSite = data?.sites.find((s) => s.siteNumber === siteOnScreen(data, site))
  // The same details as the page's cards, so they're only loaded once.
  const details = useProjectDetails(accountNumber, shownSite?.siteNumber ?? '').data
  if (!accountNumber || !tab || (isError && !data)) return undefined
  return {
    items: accountMenuItems(accountNumber, tab, data, site, details, Boolean(record)),
    site: accountSiteSwitch(accountNumber, data, site, role),
    onePage: !record && tab !== 'sites' && tab !== 'activity',
  }
}
