import type { AccountDetail, Order } from '../../api/types'
import { mainProposal, nextStep } from './accountStatus'
import type { HistoryEvent } from '../../components/data/HistoryDialog'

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
    designRequests: detail.designRequests.filter((r) => r.siteNumber === siteNumber),
    orders: detail.orders.filter((o) => o.siteNumber === siteNumber),
    // Files, notes and activity are each about a site; those about the whole account show on all.
    files: detail.files.filter(onSite(siteNumber)),
    notes: detail.notes.filter(onSite(siteNumber)),
    activity: detail.activity.filter(onSite(siteNumber)),
  }
}

/** For records about one site, or about the whole account. */
export const onSite = (siteNumber: string) => (record: { siteNumber?: string | null }) =>
  !record.siteNumber || record.siteNumber === siteNumber

/** The site a line of the activity log is about, from the site or proposal number in it. */
export const siteInText = (text: string) => /\b\d{3}-\d{4}-\d{2}\b/.exec(text)?.[0] ?? null

/** True when an order for the site was sent back to the dealer. */
export const siteNeedsYou = (detail: AccountDetail, siteNumber: string) =>
  detail.orders.some((o) => o.siteNumber === siteNumber && o.orderStatus === 'Attention Required')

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

/** The site the address names, or the one to open when it names none the account has. */
export const siteOnScreen = (detail: AccountDetail, named?: string | null): string =>
  detail.sites.find((s) => s.siteNumber === named)?.siteNumber ?? siteToOpen(detail)

/** The site a proposal, or its order, is for. Undefined when the account has no such proposal. */
export const recordSite = (detail: AccountDetail, proposalNumber: string): string | undefined =>
  detail.proposals.find((p) => p.proposalNumber === proposalNumber)?.siteNumber

/** The site's order, when it has just one and it has been submitted. */
export function onlyOrder(detail: AccountDetail, siteNumber: string): Order | undefined {
  const { orders } = siteDetail(detail, siteNumber)
  return orders.length === 1 && orders[0].orderStatus !== 'Pending Submission' ? orders[0] : undefined
}

/**
 * One site's lead status changes, from the account's activity log ("Site … status changed to Sold.
 * Notes: …"), for the Lead Status window.
 */
export function leadStatusHistory(whole: AccountDetail, siteNumber: string): HistoryEvent[] {
  const prefix = `Site ${siteNumber} status changed to `
  return whole.activity
    .filter((entry) => entry.activity.startsWith(prefix))
    .map((entry) => ({
      activity: `Changed to ${entry.activity.slice(prefix.length)}`,
      on: entry.modifiedOn,
      by: entry.modifiedBy,
    }))
}
