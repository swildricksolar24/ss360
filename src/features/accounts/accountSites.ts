import type { AccountDetail } from '../../api/types'
import { mainProposal, nextStep } from './accountStatus'

/**
 * The account with only one site's records. Files, notes, activity, contacts and referrals belong
 * to the whole account, so they stay.
 */
export function siteDetail(detail: AccountDetail, siteNumber: string): AccountDetail {
  if (detail.sites.length < 2) return detail
  return {
    ...detail,
    sites: detail.sites.filter((s) => s.siteNumber === siteNumber),
    proposals: detail.proposals.filter((p) => p.siteNumber === siteNumber),
    orders: detail.orders.filter((o) => o.siteNumber === siteNumber),
  }
}

/** True when an order for the site was sent back to the dealer. */
export const siteNeedsYou = (detail: AccountDetail, siteNumber: string) =>
  detail.orders.some((o) => o.siteNumber === siteNumber && o.orderStatus === 'Requires Attention')

/**
 * The site to open when the address doesn't name one: an order that needs changes first, then
 * anything else waiting on the dealer (not on lost sites), then the account's main proposal.
 */
export function siteToOpen(detail: AccountDetail): string {
  const { sites } = detail
  const site =
    sites.find((s) => siteNeedsYou(detail, s.siteNumber)) ??
    sites.find(
      (s) => s.siteStatus !== 'Lost' && nextStep(siteDetail(detail, s.siteNumber)).tone === 'need',
    ) ??
    sites.find((s) => s.siteNumber === mainProposal(detail)?.siteNumber) ??
    sites[0]
  return site?.siteNumber ?? ''
}
