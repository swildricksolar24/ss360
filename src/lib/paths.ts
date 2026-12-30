/** The account page's Details tab, with one of its sites' cards (or all of them) open for editing. */
export const projectDetailsPath = (accountNumber: string, siteNumber: string, card = 'true') =>
  `/accounts/${accountNumber}/details?site=${encodeURIComponent(siteNumber)}&edit=${card}`

/** The account page at one of its sections, showing one of its sites. */
export const accountPath = (accountNumber: string, section: string, siteNumber?: string) =>
  `/accounts/${accountNumber}/${section}${siteNumber ? `?site=${encodeURIComponent(siteNumber)}` : ''}`

/** The form for a new proposal of one type (solar, addOn or service), for one of an account's sites. */
export const newProposalPath = (accountNumber: string, siteNumber: string, type: string) =>
  `/accounts/${accountNumber}/proposals/new?site=${encodeURIComponent(siteNumber)}&type=${type}`

/** A saved proposal's own page. */
export const proposalPath = ({
  accountNumber,
  proposalNumber,
}: {
  accountNumber: string
  proposalNumber: string
}) => `/accounts/${accountNumber}/proposals/${proposalNumber}`

export type OrderTab = 'commission' | 'overview' | 'proposal' | 'checklist' | 'accounting' | 'project'

/** A submitted order, inside its account, at one of its tabs. */
export const orderPath = (
  { accountNumber, proposalNumber }: { accountNumber: string; proposalNumber: string },
  tab: OrderTab = 'overview',
) => `/accounts/${accountNumber}/orders/${proposalNumber}/${tab}`

/** A design request's window, on the office's Request page. */
export const requestPath = (requestNumber: string) => `/requests?request=${encodeURIComponent(requestNumber)}`

/** A dealer's User Details, for the office. */
export const dealerPath = (userId: string) => `/users/${userId}`

/** One person's conversation, on the office's Chat page. */
export const chatPath = (personId: string) => `/chat?person=${encodeURIComponent(personId)}`

/** A message sent to several people, or without an id the one being written. */
export const campaignPath = (id = 'new') => `/chat?campaign=${encodeURIComponent(id)}`

/** An order still to submit, inside its account. */
export const pendingOrderPath = ({
  accountNumber,
  proposalNumber,
}: {
  accountNumber: string
  proposalNumber: string
}) => `/accounts/${accountNumber}/orders/${proposalNumber}`

/** Where an order's number leads: inside its account. One still to submit has no tabs yet, so it opens without. */
export const orderLinkPath = (
  order: { accountNumber: string; proposalNumber: string; orderStatus: string },
  tab: OrderTab,
) => (order.orderStatus === 'Pending Submission' ? pendingOrderPath(order) : orderPath(order, tab))

/**
 * The live portal's separate design app, which asks for a portal sign-in. The portal opens it at one
 * design from a proposal, with a key it makes there; without one, this is only the app's front door.
 */
export const designStudioUrl = 'https://portal.solartopps.com/dstudio/'
