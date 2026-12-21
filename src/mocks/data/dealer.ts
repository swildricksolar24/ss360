import type {
  Account,
  AccountDetail,
  AccountFile,
  AccountNote,
  AccountSource,
  ActivityEntry,
  Commission,
  CommissionEntry,
  Contact,
  DashboardData,
  DashboardFilter,
  DashboardRow,
  DocumentStatus,
  Order,
  PortalUser,
  Proposal,
  Referral,
  Resource,
  SalesData,
  SalesReportRow,
  Site,
  SiteStatus,
} from '../../api/types'

/**
 * Made-up sample data for the Dealer view. Shapes and formats copy the live portal
 * (docs/portal-map.md); every name, address, phone and email is invented. Phone numbers use
 * the 555-01xx range reserved for fiction, and emails use example.com.
 *
 * A seeded random generator keeps the data the same on every load, so tests and stories
 * can rely on it. Product, utility and plan names are business catalog data (see the map).
 */

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = seeded(360)
const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]
const between = (min: number, max: number) => Math.floor(min + random() * (max - min + 1))
const round2 = (n: number) => Math.round(n * 100) / 100

/** The prototype's "today", so dates stay put: Dec 21, 2026. */
const today = new Date('2026-12-21T12:00:00')
function daysAgo(days: number, hour = between(8, 17)): string {
  const d = new Date(today)
  d.setDate(d.getDate() - days)
  d.setHours(hour, between(0, 59), 0, 0)
  return d.toISOString()
}

const firstNames = [
  'Avery',
  'Blake',
  'Cameron',
  'Dakota',
  'Elliot',
  'Finley',
  'Gray',
  'Harper',
  'Indigo',
  'Jules',
  'Kendall',
  'Logan',
  'Marley',
  'Noel',
  'Oakley',
  'Parker',
  'Quinn',
  'Reese',
  'Sawyer',
  'Tatum',
  'Rowan',
  'Skyler',
  'Emery',
  'Hollis',
] as const
const lastNames = [
  'Ashford',
  'Bramble',
  'Calloway',
  'Dunmore',
  'Everly',
  'Fairweather',
  'Galloway',
  'Hartwell',
  'Ironwood',
  'Juniper',
  'Kingsley',
  'Larkspur',
  'Merriweather',
  'Northcott',
  'Oakridge',
  'Pemberton',
  'Quillfeather',
  'Redfern',
  'Silverton',
  'Thistlewood',
  'Underhill',
  'Vantassel',
  'Whitlock',
  'Yarrow',
] as const
const reps = ['Jordan Avery', 'Casey Morgan', 'Riley Chen', 'Taylor Brooks', 'Morgan Ellis'] as const
const streets = [
  'Saguaro Way',
  'Mesquite Ln',
  'Palo Verde Dr',
  'Ocotillo Rd',
  'Desert Bloom Ct',
  'Copper Ridge Ave',
  'Sunset Mesa Dr',
  'Cholla St',
  'Agave Trl',
  'Ironwood Pl',
] as const
const cities = [
  'Phoenix',
  'Mesa',
  'Chandler',
  'Gilbert',
  'Tempe',
  'Scottsdale',
  'Glendale',
  'Peoria',
] as const
const areaCodes = ['480', '602', '623'] as const
const sources: AccountSource[] = [
  'Canvassing',
  'Event',
  'Office',
  'Referral',
  'Self-generated',
  'SunPower',
  'Website',
]
const utilities = ['Arizona Public Service Co', 'Salt River Project', 'Tucson Electric Power'] as const
const panels = ['HiS-S410YH(BK)', 'Panasonic EVPV410', 'REC Alpha Pure-R 410'] as const
const batteries = [
  'Powerwall 3: 1707000-xx-y',
  'PW3 Expansion: 1807000-xx-y',
  'Enphase IQ Battery 5P',
] as const
const plans = ['10-499 # 4540 CH', '10-649 Dividend', '20-399 Sungage', 'Purchase - Discount'] as const

let phoneSerial = 100
const phone = () => `(${pick(areaCodes)}) 555-${String((phoneSerial++ % 100) + 100).padStart(4, '0')}`
const emailFor = (name: string) => `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`

/** Orders with both documents signed take these statuses in turn, so every dashboard card has rows. */
const signedOrderStatuses = ['Pending Submission', 'Requires Attention', 'Submitted', 'Approved'] as const
let signedOrders = 0

export const accounts: Account[] = []
export const sites: Site[] = []
export const proposals: Proposal[] = []

firstNames.forEach((first, i) => {
  const name = `${first} ${lastNames[i]}`
  const accountNumber = `C${1000101 + i}`
  const rep = pick(reps)
  const siteCount = random() < 0.2 ? 2 : 1
  let lastModified = 400

  for (let s = 1; s <= siteCount; s++) {
    const siteNumber = `${101 + i}-${String(i + 1).padStart(4, '0')}-${String(s).padStart(2, '0')}`
    const proposalCount = between(0, 3)
    const siteStatus: SiteStatus =
      proposalCount === 0
        ? pick(['New Lead', 'Contacted', 'Lost'] as const)
        : pick(['Proposal Sent', 'Sold'] as const)
    const siteModified = between(1, 120)
    lastModified = Math.min(lastModified, siteModified)
    sites.push({
      siteNumber,
      accountNumber,
      name,
      address: `${between(1200, 9800)} ${pick(streets)}, ${pick(cities)}, AZ ${between(85003, 85396)}`,
      siteStatus,
      accountRep: rep,
      type: random() < 0.85 ? 'Residential' : 'Commercial',
      utility: pick(utilities),
      usageKwh: between(60, 240) * 100,
      lastModified: daysAgo(siteModified),
    })

    for (let p = 1; p <= proposalCount; p++) {
      const isAddOn = random() < 0.2
      const status = pick(['Created', 'Sent', 'Accepted', 'Accepted', 'Canceled'] as const)
      const accepted = status === 'Accepted'
      const docs = (): DocumentStatus =>
        accepted ? pick(['Not Sent', 'Sent', 'Signed', 'Signed', 'Signed'] as const) : 'Not Sent'
      const agreement = docs()
      const utilityPacket = docs()
      const bothSigned = agreement === 'Signed' && utilityPacket === 'Signed'
      const panelQty = isAddOn ? null : between(14, 34)
      const modified = between(1, 90)
      lastModified = Math.min(lastModified, modified)
      proposals.push({
        proposalNumber: `${siteNumber}-${String(p).padStart(2, '0')}`,
        accountNumber,
        siteNumber,
        name,
        proposalName: isAddOn ? 'Battery add-on' : `${panelQty} panel system`,
        accountRep: rep,
        type: isAddOn ? 'Add On' : 'Solar',
        status,
        designStatus: status === 'Canceled' ? 'Invalid' : pick(['Draft', 'Requested', 'Completed'] as const),
        kwDc: panelQty ? round2(panelQty * 0.41) : null,
        panel: isAddOn ? null : pick(panels),
        panelQty,
        battery: random() < 0.7 ? pick(batteries) : null,
        batteryQty: between(1, 2),
        agreement,
        utilityPacket,
        orderStatus: !accepted
          ? null
          : bothSigned
            ? signedOrderStatuses[signedOrders++ % signedOrderStatuses.length]
            : 'Pending Submission',
        acceptedOn: accepted ? daysAgo(modified + between(1, 20)) : null,
        lastModified: daysAgo(modified),
      })
    }
  }

  accounts.push({
    accountNumber,
    name,
    phone: phone(),
    email: emailFor(name),
    accountRep: rep,
    source: pick(sources),
    siteCount,
    lastModified: daysAgo(lastModified),
    status: random() < 0.9 ? 'Active' : 'Inactive',
  })
})

export const orders: Order[] = proposals
  .filter((p) => p.orderStatus !== null && p.acceptedOn !== null)
  .map((p) => {
    const submitted = p.orderStatus !== 'Pending Submission'
    return {
      proposalNumber: p.proposalNumber,
      accountNumber: p.accountNumber,
      accountRep: p.accountRep,
      name: p.name,
      type: p.type,
      planName: pick(plans),
      acceptedOn: p.acceptedOn!,
      submittedOn: submitted ? p.lastModified : null,
      agreement: p.agreement,
      utilityPacket: p.utilityPacket,
      documentStatus: p.agreement === 'Signed' && p.utilityPacket === 'Signed' ? 'Complete' : 'Incomplete',
      engineeringStatus: !submitted
        ? 'Not Started'
        : p.orderStatus === 'Approved'
          ? 'Completed'
          : 'In Progress',
      orderStatus: p.orderStatus!,
    }
  })

function dashboardFilters(p: Proposal): DashboardFilter[] {
  const filters: DashboardFilter[] = []
  if (p.status === 'Accepted' && (p.agreement === 'Not Sent' || p.utilityPacket === 'Not Sent'))
    filters.push('documentsNotSent')
  if (p.orderStatus === 'Pending Submission' && p.agreement === 'Signed' && p.utilityPacket === 'Signed')
    filters.push('readyToSubmit')
  if (p.orderStatus === 'Requires Attention') filters.push('requiresAttention')
  if (p.status === 'Sent') filters.push('manualAccept')
  return filters
}

const dashboardRows: DashboardRow[] = proposals
  .map((p) => ({
    proposalNumber: p.proposalNumber,
    accountNumber: p.accountNumber,
    accountRep: p.accountRep,
    accountName: p.name,
    acceptedOn: p.acceptedOn,
    agreement: p.agreement,
    utilityPacket: p.utilityPacket,
    filters: dashboardFilters(p),
  }))
  .filter((r) => r.filters.length > 0)

const commissions: Commission[] = orders
  .filter((o) => o.orderStatus !== 'Pending Submission')
  .map((o, i) => {
    const net = between(15, 60) * 100
    const paid = o.orderStatus === 'Approved' ? (random() < 0.5 ? net : net / 2) : 0
    return {
      agreementNumber: `AG-${20401 + i}`,
      accountRep: o.accountRep,
      name: o.name,
      netCommission: net,
      paid,
      pending: net - paid,
      status: paid === net ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Pending',
      approvedOn: o.submittedOn ?? o.acceptedOn,
    }
  })

const commissionEntries: CommissionEntry[] = commissions.flatMap((c, i) => {
  const entries: CommissionEntry[] = [
    {
      id: `E${i}-1`,
      agreementNumber: c.agreementNumber,
      name: c.name,
      description: 'Commission earned',
      amount: c.netCommission,
      postedOn: c.approvedOn,
    },
  ]
  if (c.paid > 0)
    entries.push({
      id: `E${i}-2`,
      agreementNumber: c.agreementNumber,
      name: c.name,
      description: c.paid === c.netCommission ? 'Paid in full' : 'Advance paid',
      amount: -c.paid,
      postedOn: daysAgo(between(1, 10)),
    })
  return entries
})

export const sales: SalesData = { summary: commissions, entries: commissionEntries }

export const dashboard: DashboardData = {
  commissionsLast30Days: commissions
    .filter((c) => new Date(c.approvedOn) >= new Date('2026-11-21'))
    .reduce((sum, c) => sum + c.netCommission, 0),
  rows: dashboardRows,
}

export const salesReport: SalesReportRow[] = orders
  .filter((o) => o.orderStatus !== 'Pending Submission')
  .map((o) => {
    const proposal = proposals.find((p) => p.proposalNumber === o.proposalNumber)!
    const site = sites.find((s) => s.siteNumber === proposal.siteNumber)!
    const commission = commissions.find((c) => c.name === o.name)!
    const kw = proposal.kwDc ?? 0
    const gross = round2(kw * 1000 * 3.1 + (proposal.battery ? 14500 : 0))
    return {
      projectDetails: `${o.name} · ${o.proposalNumber}`,
      siteCompanyName: site.type === 'Commercial' ? `${o.name.split(' ')[1]} Holdings LLC` : null,
      energyConsultant: o.accountRep,
      approvedOn: o.submittedOn ?? o.acceptedOn,
      kw,
      grossSale: gross,
      planType: o.planName,
      markup: round2(gross * 0.08),
      cos: round2(gross * 0.62),
      discount: between(0, 4) * 250,
      backCharge: random() < 0.2 ? 350 : 0,
      netCommission: commission.netCommission,
      paid: commission.paid,
      pending: commission.pending,
    }
  })

export const resources: Resource[] = [
  ['Library', 'Dealer Onboarding Guide', 'PDF', 210],
  ['Library', 'Tesla Powerwall 3 Spec Sheet', 'PDF', 160],
  ['Library', 'Building a Proposal, Step by Step', 'Video', 95],
  ['Library', 'Commission Schedule 2026', 'Spreadsheet', 340],
  ['Library', 'Site Survey Photo Checklist', 'Document', 75],
  ['Library', 'Solar Suite 360 Logo Pack', 'Image', 400],
  ['Library', 'Utility Packet Requirements', 'PDF', 30],
  ['Software Updates', 'Release Notes: December 2026', 'PDF', 6],
  ['Software Updates', 'Release Notes: November 2026', 'PDF', 36],
  ['Software Updates', 'New Order Checklist Walkthrough', 'Video', 50],
].map(([tab, title, fileFormat, days], i) => ({
  id: `R${i + 1}`,
  tab: tab as Resource['tab'],
  title: title as string,
  fileFormat: fileFormat as Resource['fileFormat'],
  uploadDate: daysAgo(days as number),
}))

export const users: PortalUser[] = [
  ['Dana Dealer', 'Dealer'],
  ['Sam Whitaker', 'Dealer Manager'],
  ...reps.map((r) => [r, 'Energy Consultant']),
  ['Lee Fontaine', 'Energy Consultant'],
].map(([name, role], i) => ({
  id: `U${i + 1}`,
  name,
  email: emailFor(name),
  phone: phone(),
  role: role as PortalUser['role'],
  modified: daysAgo(between(2, 200)),
  status: name === 'Lee Fontaine' ? 'Inactive' : 'Active',
}))

const noteTexts = [
  'Left a voicemail',
  'Customer asked for a battery quote',
  'Tried to connect with the customer',
  'Utility bill received',
  'Site survey scheduled',
] as const

/** Builds the account page's data from the lists above. */
export function accountDetail(accountNumber: string): AccountDetail | undefined {
  const account = accounts.find((a) => a.accountNumber === accountNumber)
  if (!account) return undefined
  const local = seeded(Number(accountNumber.slice(1)))
  const n = (max: number) => Math.floor(local() * (max + 1))
  const accountProposals = proposals.filter((p) => p.accountNumber === accountNumber)

  const files: AccountFile[] = Array.from({ length: n(3) }, (_, i) => ({
    name: ['utility-bill-october.pdf', 'roof-photos.zip', 'signed-agreement.pdf', 'site-survey.pdf'][i],
    date: daysAgo(10 + i * 7),
    type: (['Utility', 'Other', 'Archive', 'Other'] as const)[i],
  }))
  const notes: AccountNote[] = Array.from({ length: n(3) }, (_, i) => ({
    type: accountProposals[i] ? 'Proposal' : 'Site Status',
    proposalNumber: accountProposals[i]?.proposalNumber ?? null,
    note: noteTexts[(i + n(4)) % noteTexts.length],
    createdBy: account.accountRep,
    modifiedOn: daysAgo(3 + i * 2),
  }))
  const activity: ActivityEntry[] = [
    { activity: 'Account created', modifiedBy: account.accountRep, modifiedOn: daysAgo(120) },
    ...accountProposals.map((p, i) => ({
      activity: `Proposal ${p.proposalNumber} ${p.status === 'Accepted' ? 'accepted' : 'created'}`,
      modifiedBy: account.accountRep,
      modifiedOn: daysAgo(60 - i * 5),
    })),
  ]
  const contacts: Contact[] = Array.from({ length: n(2) }, (_, i) => {
    const name = `${firstNames[(firstNames.length - 1 - i) % firstNames.length]} ${account.name.split(' ')[1]}`
    return {
      name,
      email: emailFor(name),
      phone: `(602) 555-01${String(50 + i).padStart(2, '0')}`,
      modified: daysAgo(20 + i),
    }
  })
  const referrals: Referral[] = Array.from({ length: n(1) }, () => {
    const name = `${firstNames[(Number(accountNumber.slice(1)) + 5) % firstNames.length]} Oakes`
    return {
      name,
      phone: '(480) 555-0177',
      email: emailFor(name),
      relation: 'Friend',
      type: 'Homeowner',
      modified: daysAgo(14),
    }
  })

  return {
    account,
    sites: sites.filter((s) => s.accountNumber === accountNumber),
    proposals: accountProposals,
    orders: orders.filter((o) => o.accountNumber === accountNumber),
    files,
    notes,
    activity,
    contacts,
    referrals,
  }
}
