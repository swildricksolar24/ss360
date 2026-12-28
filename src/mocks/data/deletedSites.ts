/** Sites deleted since the page loaded. Everything on them goes too: proposals, orders, commissions. */
const deleted = new Set<string>()

export const deleteSite = (siteNumber: string) => void deleted.add(siteNumber)
export const resetDeletedSites = () => deleted.clear()

/** Whether a site is still there. Also for anything with a proposal number, which starts with the site's. */
export const isKept = (record: { siteNumber?: string; proposalNumber?: string | null }) => {
  const { siteNumber, proposalNumber } = record
  const site = siteNumber ?? proposalNumber?.slice(0, proposalNumber.lastIndexOf('-'))
  return site === undefined || !deleted.has(site)
}
