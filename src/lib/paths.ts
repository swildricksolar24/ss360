/** The Project Details form for one of an account's sites. */
export const projectDetailsPath = (accountNumber: string, siteNumber: string) =>
  `/accounts/${accountNumber}/details/edit?site=${encodeURIComponent(siteNumber)}`

/** The account page at one of its sections, showing one of its sites. */
export const accountPath = (accountNumber: string, section: string, siteNumber?: string) =>
  `/accounts/${accountNumber}/${section}${siteNumber ? `?site=${encodeURIComponent(siteNumber)}` : ''}`

/** The form for a new proposal for one of an account's sites. */
export const newProposalPath = (accountNumber: string, siteNumber: string) =>
  `/accounts/${accountNumber}/proposals/new?site=${encodeURIComponent(siteNumber)}`

/** A saved proposal's own page. */
export const proposalPath = ({
  accountNumber,
  proposalNumber,
}: {
  accountNumber: string
  proposalNumber: string
}) => `/accounts/${accountNumber}/proposals/${proposalNumber}`
