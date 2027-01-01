import type {
  BonusTier,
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
  MainService,
  Order,
  PortalUser,
  Proposal,
  Referral,
  Resource,
  SalesData,
  SalesReport,
  SalesReportRow,
  Site,
  SiteStatus,
} from '../../api/types'
import { fixText, openFixes } from '../../features/orders/fixReasons'
import { reviewStatuses } from '../../features/orders/orderReview'
import { entriesFor } from './commissionEntries'
import { dealershipOf } from './dealerships'
import { isFinanced, sampleWork, type OrderWork } from './orderWork'
import { today } from './today'
import { samplePlanFor } from './utilities'

/**
 * Made-up sample data for the Dealer view. Shapes and formats copy the live portal
 * (docs/portal-map.md); every name, address, phone and email is invented. Phone numbers use
 * the 555-01xx range reserved for fiction, and emails use example.com.
 *
 * A seeded random generator keeps the data the same on every load, so tests and stories
 * can rely on it. Product, utility and plan names are business catalog data (see the map).
 */

export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = seeded(360)
export const pick = <T>(list: readonly T[], from = random): T => list[Math.floor(from() * list.length)]
export const between = (min: number, max: number, from = random) => Math.floor(min + from() * (max - min + 1))
export const round2 = (n: number) => Math.round(n * 100) / 100

export { today }
function daysAgo(days: number, hour = between(8, 17)): string {
  const d = new Date(today)
  d.setDate(d.getDate() - days)
  d.setHours(hour, between(0, 59), 0, 0)
  return d.toISOString()
}

export const firstNames = [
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
export const streets = [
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
export const cities = [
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
export const sources: AccountSource[] = [
  'Canvassing',
  'Event',
  'Office',
  'Referral',
  'Self-generated',
  'SunPower',
  'Website',
]
export const utilities = ['Arizona Public Service Co', 'Salt River Project', 'Tucson Electric Power'] as const
export const panels = ['HiS-S410YH(BK)', 'Panasonic EVPV410', 'REC Alpha Pure-R 410'] as const
export const batteries = [
  'Powerwall 3: 1707000-xx-y',
  'PW3 Expansion: 1807000-xx-y',
  'Enphase IQ Battery 5P',
] as const
export const plans = ['10-499 # 4540 CH', '10-649 Dividend', '20-399 Sungage', 'Purchase - Discount'] as const

let phoneSerial = 100
const phone = () => `(${pick(areaCodes)}) 555-${String((phoneSerial++ % 100) + 100).padStart(4, '0')}`
export const emailFor = (name: string) => `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`

/** Orders with both documents signed take these statuses in turn, so every dashboard card has rows. */
const signedOrderStatuses = ['Pending Submission', 'Attention Required', 'Under Review', 'Approved'] as const
let signedOrders = 0

/** Panel ratings that go together on the live portal. Sites take them in turn. */
export const mainServices: MainService[] = [
  { serviceRating: 200, mainBreaker: 200, busbarRating: 200 },
  { serviceRating: 200, mainBreaker: 200, busbarRating: 225 },
  { serviceRating: 100, mainBreaker: 100, busbarRating: 125 },
  { serviceRating: 400, mainBreaker: 200, busbarRating: 400 },
]
const nextMainService = () => mainServices[sites.length % mainServices.length]

export const accounts: Account[] = []
export const sites: Site[] = []
export const proposals: Proposal[] = []

/** A business customer's company, e.g. "Finch Holdings LLC". */
const companyOf = (customer: string) => `${customer.split(' ')[1]} Holdings LLC`

/**
 * The rest of an account's fields. Worked out from its other records rather than drawn at random,
 * so adding them leaves the rest of the sample data as it was.
 */
function withExtras(account: AccountBasics, index: number): Account {
  const own = proposals.filter((p) => p.accountNumber === account.accountNumber)
  const isBusiness = sites.some((s) => s.accountNumber === account.accountNumber && s.type === 'Commercial')
  const created = new Date(today)
  created.setDate(created.getDate() - 130 - index * 9)
  return {
    ...account,
    company: isBusiness ? companyOf(account.name) : null,
    title: isBusiness ? (index % 2 ? 'Facilities Manager' : 'Owner') : null,
    proposalCount: own.length,
    orderCount: own.filter((p) => p.orderStatus !== null).length,
    role: 'Energy Consultant',
    referralName:
      account.source === 'Referral' ? `${firstNames[(index + 9) % firstNames.length]} Oakes` : null,
    createdOn: created.toISOString(),
  }
}
type AccountBasics = Omit<
  Account,
  'company' | 'title' | 'proposalCount' | 'orderCount' | 'role' | 'referralName' | 'createdOn'
>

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
      mainService: nextMainService(),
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
        // A battery add-on always has one.
        battery: (random() < 0.7 ? pick(batteries) : null) ?? (isAddOn ? batteries[0] : null),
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

  const account: AccountBasics = {
    accountNumber,
    name,
    phone: phone(),
    email: emailFor(name),
    accountRep: rep,
    source: pick(sources),
    siteCount,
    lastModified: daysAgo(lastModified),
    status: random() < 0.9 ? 'Active' : 'Inactive',
  }
  accounts.push(withExtras(account, i))
})

/**
 * Accounts that have been deactivated, each with one site and no proposals. Written out in full,
 * not generated, so adding them leaves the rest of the sample data as it was.
 */
const deactivated = [
  [
    'Briar Stonebrook',
    'Jordan Avery',
    'Website',
    '2026-12-18T10:12:00',
    '4120 Cholla St, Mesa, AZ 85204',
    'Lost',
  ],
  ['Linden Marsh', 'Riley Chen', 'Event', '2026-12-15T14:40:00', '7315 Agave Trl, Tempe, AZ 85281', 'Lost'],
  [
    'Robin Ashdown',
    'Casey Morgan',
    'Referral',
    '2026-12-09T09:05:00',
    '2208 Ocotillo Rd, Peoria, AZ 85345',
    'Contacted',
  ],
  [
    'Sage Holloway',
    'Taylor Brooks',
    'Canvassing',
    '2026-12-07T16:22:00',
    '5960 Saguaro Way, Gilbert, AZ 85233',
    'Lost',
  ],
  [
    'Wren Larkin',
    'Morgan Ellis',
    'Office',
    '2026-11-24T11:48:00',
    '1874 Mesquite Ln, Chandler, AZ 85224',
    'Contacted',
  ],
] as const

deactivated.forEach(([name, accountRep, source, modified, address, siteStatus], i) => {
  const n = firstNames.length + i + 1
  const accountNumber = `C${1000100 + n}`
  const lastModified = new Date(modified).toISOString()
  sites.push({
    siteNumber: `${100 + n}-${String(n).padStart(4, '0')}-01`,
    accountNumber,
    name,
    address,
    siteStatus,
    accountRep,
    type: 'Residential',
    utility: utilities[i % utilities.length],
    usageKwh: 9600 + i * 1200,
    mainService: nextMainService(),
    lastModified,
  })
  const account: AccountBasics = {
    accountNumber,
    name,
    phone: `(${areaCodes[i % areaCodes.length]}) 555-${String(150 + i).padStart(4, '0')}`,
    email: emailFor(name),
    accountRep,
    source,
    siteCount: 1,
    lastModified,
    status: 'Inactive',
  }
  accounts.push(withExtras(account, n - 1))
})

/**
 * One account with three sites at different points: an order that needs changes, documents to send,
 * and a new lead. Written out in full, like the deactivated accounts, for the same reason.
 */
function addSeveralSitesAccount() {
  const n = firstNames.length + deactivated.length + 1
  const accountNumber = `C${1000100 + n}`
  const name = 'Marlow Finch'
  const accountRep = 'Casey Morgan'
  const site = (s: number) => `${100 + n}-${String(n).padStart(4, '0')}-${String(s).padStart(2, '0')}`
  const day = (iso: string) => new Date(`${iso}T10:30:00`).toISOString()

  const siteBasics = { accountNumber, name, accountRep, type: 'Residential' as const, utility: utilities[1] }
  sites.push(
    {
      ...siteBasics,
      siteNumber: site(1),
      address: '3318 Cholla St, Tempe, AZ 85282',
      siteStatus: 'Sold',
      usageKwh: 15400,
      mainService: mainServices[0],
      lastModified: day('2026-12-08'),
    },
    {
      ...siteBasics,
      siteNumber: site(2),
      address: '6042 Agave Trl, Mesa, AZ 85205',
      siteStatus: 'Sold',
      usageKwh: 11800,
      mainService: mainServices[1],
      lastModified: day('2026-12-11'),
    },
    {
      ...siteBasics,
      siteNumber: site(3),
      address: '1507 Ironwood Pl, Gilbert, AZ 85234',
      siteStatus: 'New Lead',
      usageKwh: 9200,
      mainService: mainServices[2],
      lastModified: day('2026-12-02'),
    },
  )

  const proposalBasics = { accountNumber, name, accountRep, type: 'Solar' as const, panel: panels[2] }
  proposals.push(
    {
      ...proposalBasics,
      proposalNumber: `${site(1)}-01`,
      siteNumber: site(1),
      proposalName: '20 panel system',
      status: 'Canceled',
      designStatus: 'Invalid',
      kwDc: 8.2,
      panelQty: 20,
      battery: null,
      batteryQty: null,
      agreement: 'Not Sent',
      utilityPacket: 'Not Sent',
      orderStatus: null,
      acceptedOn: null,
      lastModified: day('2026-11-06'),
    },
    {
      ...proposalBasics,
      proposalNumber: `${site(1)}-02`,
      siteNumber: site(1),
      proposalName: '24 panel system',
      status: 'Accepted',
      designStatus: 'Completed',
      kwDc: 9.84,
      panelQty: 24,
      battery: batteries[0],
      batteryQty: 1,
      agreement: 'Signed',
      utilityPacket: 'Signed',
      orderStatus: 'Attention Required',
      acceptedOn: day('2026-11-20'),
      lastModified: day('2026-12-08'),
    },
    {
      ...proposalBasics,
      proposalNumber: `${site(2)}-01`,
      siteNumber: site(2),
      proposalName: '18 panel system',
      status: 'Accepted',
      designStatus: 'Completed',
      kwDc: 7.38,
      panelQty: 18,
      battery: null,
      batteryQty: null,
      agreement: 'Not Sent',
      utilityPacket: 'Not Sent',
      orderStatus: 'Pending Submission',
      acceptedOn: day('2026-12-11'),
      lastModified: day('2026-12-11'),
    },
  )

  const account: AccountBasics = {
    accountNumber,
    name,
    phone: '(480) 555-0156',
    email: emailFor(name),
    accountRep,
    source: 'Referral',
    siteCount: 3,
    lastModified: day('2026-12-11'),
    status: 'Active',
  }
  accounts.push(withExtras(account, n - 1))
}
addSeveralSitesAccount()

/**
 * Customers whose projects were approved earlier in 2026, so the yearly report has every month.
 * They use their own random numbers, so adding them leaves the rest of the sample data as it was.
 */
const pastRandom = seeded(2026)
const projectsPerMonth = [2, 2, 3, 2, 3, 3, 2, 3, 2, 2] // January to October
const pastAccounts = new Set<string>()
const randomFor = (accountNumber: string) => (pastAccounts.has(accountNumber) ? pastRandom : random)

projectsPerMonth.forEach((count, month) => {
  for (let i = 0; i < count; i++) {
    const k = pastAccounts.size
    const n = firstNames.length + deactivated.length + 2 + k
    const accountNumber = `C${1000100 + n}`
    const siteNumber = `${100 + n}-${String(n).padStart(4, '0')}-01`
    const name = `${firstNames[k % firstNames.length]} ${lastNames[(k + 7) % lastNames.length]}`
    const accountRep = pick(reps, pastRandom)
    const day = 3 + i * 9 + between(0, 6, pastRandom)
    const before = (days: number) => new Date(2026, month, day - days, 10, 30).toISOString()
    const panelQty = between(16, 40, pastRandom)
    pastAccounts.add(accountNumber)
    sites.push({
      siteNumber,
      accountNumber,
      name,
      address: `${between(1200, 9800, pastRandom)} ${pick(streets, pastRandom)}, ${pick(cities, pastRandom)}, AZ ${between(85003, 85396, pastRandom)}`,
      siteStatus: 'Sold',
      accountRep,
      type: pastRandom() < 0.85 ? 'Residential' : 'Commercial',
      utility: pick(utilities, pastRandom),
      usageKwh: between(80, 240, pastRandom) * 100,
      mainService: nextMainService(),
      lastModified: before(0),
    })
    proposals.push({
      proposalNumber: `${siteNumber}-01`,
      accountNumber,
      siteNumber,
      name,
      proposalName: `${panelQty} panel system`,
      accountRep,
      type: 'Solar',
      status: 'Accepted',
      designStatus: 'Completed',
      kwDc: round2(panelQty * 0.41),
      panel: pick(panels, pastRandom),
      panelQty,
      battery: pastRandom() < 0.5 ? pick(batteries, pastRandom) : null,
      batteryQty: 1,
      agreement: 'Signed',
      utilityPacket: 'Signed',
      orderStatus: 'Approved',
      acceptedOn: before(12),
      lastModified: before(0),
    })
    const account: AccountBasics = {
      accountNumber,
      name,
      phone: `(${areaCodes[k % areaCodes.length]}) 555-${String(160 + k).padStart(4, '0')}`,
      email: emailFor(name),
      accountRep,
      source: pick(sources, pastRandom),
      siteCount: 1,
      lastModified: before(0),
      status: 'Active',
    }
    accounts.push({ ...withExtras(account, n - 1), createdOn: before(120) })
  }
})

for (const site of sites) site.ratePlan = samplePlanFor(site.utility)

export function makeOrder(p: Proposal, planName: string): Order {
  const submitted = p.orderStatus !== 'Pending Submission'
  const order = {
    proposalNumber: p.proposalNumber,
    accountNumber: p.accountNumber,
    siteNumber: p.siteNumber,
    accountRep: p.accountRep,
    name: p.name,
    type: p.type,
    planName,
    acceptedOn: p.acceptedOn!,
    submittedOn: submitted ? p.lastModified : null,
    agreement: p.agreement,
    utilityPacket: p.utilityPacket,
    orderStatus: p.orderStatus!,
    dealer: dealershipOf(p.accountNumber).company,
  }
  return { ...order, ...officeColumns(order, sampleWork(order)) }
}

/** What the lists show of the office's work on an order. */
export function officeColumns(
  order: Pick<Order, 'planName' | 'submittedOn'>,
  { review, assignments, fixes }: Pick<OrderWork, 'review' | 'assignments' | 'fixes'>,
): Pick<Order, 'documentStatus' | 'engineeringStatus' | 'processor' | 'fixes'> {
  return {
    ...(order.submittedOn
      ? reviewStatuses(review, isFinanced(order))
      : { documentStatus: null, engineeringStatus: null }),
    processor: assignments.at(-1)?.to ?? null,
    fixes,
  }
}

export const orders: Order[] = proposals
  .filter((p) => p.orderStatus !== null && p.acceptedOn !== null)
  .map((p) => makeOrder(p, pick(plans, randomFor(p.accountNumber))))

function dashboardFilters(p: Proposal): DashboardFilter[] {
  const filters: DashboardFilter[] = []
  if (p.status === 'Accepted' && (p.agreement === 'Not Sent' || p.utilityPacket === 'Not Sent'))
    filters.push('documentsNotSent')
  // Documents can follow, so nothing keeps an accepted one from going in.
  if (p.orderStatus === 'Pending Submission') filters.push('readyToSubmit')
  if (p.orderStatus === 'Attention Required') filters.push('requiresAttention')
  if (p.status === 'Sent') filters.push('manualAccept')
  return filters
}

/** The proposals waiting on something, for the dashboard's cards. */
export const dashboardRows = (all: Proposal[], itsOrders: Order[]): DashboardRow[] =>
  all
    .map((p) => ({
      proposalNumber: p.proposalNumber,
      accountNumber: p.accountNumber,
      siteNumber: p.siteNumber,
      accountRep: p.accountRep,
      accountName: p.name,
      acceptedOn: p.acceptedOn,
      agreement: p.agreement,
      utilityPacket: p.utilityPacket,
      toFix:
        p.orderStatus === 'Attention Required'
          ? openFixes(itsOrders.find((o) => o.proposalNumber === p.proposalNumber)?.fixes ?? []).map(
              (fix) => fixText(fix).title,
            )
          : [],
      filters: dashboardFilters(p),
    }))
    .filter((r) => r.filters.length > 0)

const commissions: Commission[] = orders
  .filter((o) => o.orderStatus !== 'Pending Submission')
  .map((o, i) => {
    const from = randomFor(o.accountNumber)
    const isPast = pastAccounts.has(o.accountNumber)
    const net = between(15, 60, from) * 100
    // Commissions from before September have been paid in full.
    const settled = isPast && new Date(o.submittedOn!).getMonth() < 8
    const paid = settled ? net : o.orderStatus === 'Approved' ? (from() < 0.5 ? net : net / 2) : 0
    return {
      agreementNumber: `AG-${(isPast ? 20300 : 20401) + i}`,
      proposalNumber: o.proposalNumber,
      accountNumber: o.accountNumber,
      accountRep: o.accountRep,
      name: o.name,
      netCommission: net,
      paid,
      pending: net - paid,
      status: paid === net ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Pending',
      approvedOn: o.submittedOn ?? o.acceptedOn,
    }
  })

/**
 * When each commission's halves were paid: the first once the order is verified (M1), and the second
 * once it is installed (M2). Drawn before the report's numbers, so those stay as they were.
 */
const paidOn: string[][] = commissions.map((c) => {
  if (c.paid === 0) return []
  const start = new Date(c.approvedOn).getTime()
  const full = c.paid === c.netCommission
  const last = pastAccounts.has(c.accountNumber)
    ? Math.min(start + (full ? 75 : 21) * 86_400_000, today.getTime() - 86_400_000)
    : new Date(daysAgo(between(1, 10))).getTime()
  const times = full ? [start + (last - start) * 0.3, last] : [last]
  return times.map((time) => new Date(time).toISOString())
})

export const dashboardFor = (earned: Commission[], all: Proposal[], itsOrders: Order[]): DashboardData => ({
  commissionsLast30Days: earned
    .filter((c) => new Date(c.approvedOn) >= new Date('2026-11-21'))
    .reduce((sum, c) => sum + c.netCommission, 0),
  rows: dashboardRows(all, itsOrders),
})

export const dashboard: DashboardData = dashboardFor(commissions, proposals, orders)

/** Made up, and low enough for the sample months to reach. The live tiers are set by Solar Topps. */
const bonusTiers: BonusTier[] = [
  { name: 'Tier 5', overKw: 100, perWatt: 0.05 },
  { name: 'Tier 4', overKw: 75, perWatt: 0.04 },
  { name: 'Tier 3', overKw: 50, perWatt: 0.03 },
  { name: 'Tier 2', overKw: 25, perWatt: 0.02 },
  { name: 'Tier 1', overKw: 10, perWatt: 0.01 },
]

for (const site of sites) if (site.type === 'Commercial') site.companyName = companyOf(site.name)

const reportProjects: SalesReportRow[] = orders
  .filter((o) => o.orderStatus !== 'Pending Submission')
  .map((o) => {
    const proposal = proposals.find((p) => p.proposalNumber === o.proposalNumber)!
    const site = sites.find((s) => s.siteNumber === proposal.siteNumber)!
    const commission = commissions.find((c) => c.proposalNumber === o.proposalNumber)!
    const from = randomFor(o.accountNumber)
    const kw = proposal.kwDc ?? 0
    const gross = Math.round(kw * 1000 * 3.1 + (proposal.battery ? 14500 : 0))
    return {
      proposalNumber: o.proposalNumber,
      accountNumber: o.accountNumber,
      dealer: o.dealer,
      name: o.name,
      address: site.address,
      siteCompanyName: site.companyName ?? null,
      energyConsultant: o.accountRep,
      approvedOn: o.submittedOn ?? o.acceptedOn,
      kw,
      grossSale: gross,
      planType: o.planName,
      markup: Math.round(gross * 0.08),
      cos: Math.round(gross * 0.62),
      discount: between(0, 4, from) * 250,
      backCharge: from() < 0.2 ? 350 : 0,
      netCommission: commission.netCommission,
      paid: commission.paid,
      pending: commission.pending,
    }
  })

const commissionEntries: CommissionEntry[] = commissions.flatMap((c, i) =>
  entriesFor(c, i, paidOn[i], reportProjects.find((p) => p.proposalNumber === c.proposalNumber)!.backCharge),
)

export const sales: SalesData = { summary: commissions, entries: commissionEntries }

export const salesReport: SalesReport = { projects: reportProjects, bonusTiers }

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
  ['Lee Fontaine', 'Energy Consultant', 'Inactive'],
  ['Alex Wexford', 'Energy Consultant', 'Locked'],
].map(([name, role, status = 'Active'], i) => ({
  id: `U${i + 1}`,
  name,
  email: emailFor(name),
  phone: phone(),
  role: role as PortalUser['role'],
  modified: daysAgo(between(2, 200)),
  status: status as PortalUser['status'],
}))

const noteTexts = [
  'Left a voicemail',
  'Customer asked for a battery quote',
  'Tried to connect with the customer',
  'Utility bill received',
  'Site survey scheduled',
] as const

/** Builds the account page's data from the lists above. */
export function accountDetail(
  accountNumber: string,
  from = { accounts, sites, proposals, orders },
): AccountDetail | undefined {
  const account = from.accounts.find((a) => a.accountNumber === accountNumber)
  if (!account) return undefined
  const local = seeded(Number(accountNumber.slice(1)))
  const n = (max: number) => Math.floor(local() * (max + 1))
  // Past customers' history ends when their project was approved.
  const age = pastAccounts.has(accountNumber)
    ? Math.floor((today.getTime() - new Date(account.lastModified).getTime()) / 86_400_000)
    : 0
  const accountProposals = from.proposals.filter((p) => p.accountNumber === accountNumber)
  const accountSites = from.sites.filter((s) => s.accountNumber === accountNumber)
  /** Spreads the files and notes over the account's sites. */
  const siteAt = (i: number) => accountSites[i % Math.max(accountSites.length, 1)]?.siteNumber ?? null

  const files: AccountFile[] = Array.from({ length: n(3) }, (_, i) => ({
    id: `F${i + 1}`,
    siteNumber: siteAt(i),
    name: ['utility-bill-october.pdf', 'roof-photos.zip', 'signed-agreement.pdf', 'site-survey.pdf'][i],
    date: daysAgo(age + 10 + i * 7),
    type: (['Utility', 'Other', 'Archive', 'Other'] as const)[i],
    addedBy: account.accountRep,
  }))
  // Whoever sent an order in had the site's utility bill.
  for (const { proposalNumber, siteNumber, submittedOn } of from.orders)
    if (
      submittedOn &&
      accountSites.some((s) => s.siteNumber === siteNumber) &&
      !files.some((f) => f.siteNumber === siteNumber && f.type === 'Utility')
    )
      files.push({
        id: `F-${proposalNumber}`,
        siteNumber,
        name: 'utility-bill.pdf',
        date: submittedOn,
        type: 'Utility',
        addedBy: account.accountRep,
      })
  const notes: AccountNote[] = Array.from({ length: n(3) }, (_, i) => ({
    id: `N${i + 1}`,
    siteNumber: accountProposals[i]?.siteNumber ?? siteAt(i),
    type: accountProposals[i] ? 'Proposal' : 'Site Status',
    proposalNumber: accountProposals[i]?.proposalNumber ?? null,
    note: noteTexts[(i + n(4)) % noteTexts.length],
    createdBy: account.accountRep,
    modifiedOn: daysAgo(age + 3 + i * 2),
  }))
  const activity: ActivityEntry[] = [
    { id: 'A0', activity: 'Account created', modifiedBy: account.accountRep, modifiedOn: daysAgo(age + 120) },
    ...accountProposals.map((p, i) => ({
      id: `A${i + 1}`,
      siteNumber: p.siteNumber,
      activity: `Proposal ${p.proposalNumber} ${p.status === 'Accepted' ? 'accepted' : 'created'}`,
      modifiedBy: account.accountRep,
      modifiedOn: daysAgo(age + 60 - i * 5),
    })),
    // Each site's lead status, as it got there, for its history.
    ...from.sites
      .filter((site) => site.accountNumber === accountNumber && site.siteStatus !== 'New Lead')
      .flatMap((site, i) => [
        {
          id: `S${i}a`,
          siteNumber: site.siteNumber,
          activity: `Site ${site.siteNumber} status changed to Contacted. Notes: First call made`,
          modifiedBy: account.accountRep,
          modifiedOn: daysAgo(age + 100 - i * 3),
        },
        ...(site.siteStatus === 'Contacted'
          ? []
          : [
              {
                id: `S${i}b`,
                siteNumber: site.siteNumber,
                activity: `Site ${site.siteNumber} status changed to ${site.siteStatus}`,
                modifiedBy: account.accountRep,
                modifiedOn: daysAgo(age + 40 - i * 3),
              },
            ]),
      ]),
  ]
  const contacts: Contact[] = Array.from({ length: n(2) }, (_, i) => {
    const name = `${firstNames[(firstNames.length - 1 - i) % firstNames.length]} ${account.name.split(' ')[1]}`
    return {
      id: `C${i + 1}`,
      name,
      email: emailFor(name),
      phone: `(602) 555-01${String(50 + i).padStart(2, '0')}`,
      title: i === 0 ? 'Co-owner' : null,
      modified: daysAgo(age + 20 + i),
    }
  })
  // Someone who sent the customer here is often a customer too: another sample account.
  const referrer = from.accounts[(from.accounts.indexOf(account) + 1) % from.accounts.length]
  const referrals: Referral[] = Array.from({ length: n(1) }, () => {
    const name = referrer.name
    return {
      id: 'R1',
      name,
      phone: '(480) 555-0177',
      email: referrer.email ?? emailFor(name),
      relation: 'Friend',
      type: 'Homeowner',
      modified: daysAgo(age + 14),
    }
  })

  return {
    account,
    sites: from.sites.filter((s) => s.accountNumber === accountNumber),
    proposals: accountProposals,
    // The design team's list has these (designRequestsOf).
    designRequests: [],
    orders: from.orders.filter((o) => o.accountNumber === accountNumber),
    files,
    notes,
    activity,
    contacts,
    referrals,
  }
}
