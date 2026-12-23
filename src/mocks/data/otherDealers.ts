import type {
  Account,
  Commission,
  CommissionEntry,
  Order,
  OrderStatus,
  PortalUser,
  Proposal,
  SalesReportRow,
  Site,
} from '../../api/types'
import * as sample from './dealer'
import { dealerships, firstAccount } from './dealerships'
import { today } from './today'
import { samplePlanFor } from './utilities'

/**
 * Two more made-up dealerships, for the office, which sees every dealer's records. They use their own
 * random numbers, so the first dealership's sample data stays as it was.
 */

const lastNames = [
  'Abernathy',
  'Brightwater',
  'Coldwell',
  'Dellwood',
  'Elmsworth',
  'Foxglove',
  'Greenhalgh',
  'Hollowell',
  'Inglenook',
  'Jessamine',
  'Kestrel',
  'Lockridge',
  'Moonbeam',
  'Nightingale',
]

/** What each account in turn is at, so every list and card has something for each dealership. */
const steps: (OrderStatus | 'Sent' | 'Created')[] = [
  'Pending Review',
  'Under Review',
  'Approved',
  'Pending Submission',
  'Attention Required',
  'Sent',
  'Under Review',
  'Rejected',
  'Pending Review',
  'Hold',
  'Canceled',
  'Approved',
  'Pending Submission',
  'Created',
]

/** The owner first, then a manager, then the reps. */
const teams: Record<string, string[]> = {
  D1002: ['Rafe Winslow', 'Nell Hathaway', 'Drew Halloran', 'Nico Vance', 'Pat Sorrel'],
  D1003: ['Ivy Calder', 'Otis Marlowe', 'Remy Falk', 'Shea Lindqvist', 'Toby Marsh'],
}
const roles = ['Dealer', 'Dealer Manager'] as const

export const others = {
  accounts: [] as Account[],
  sites: [] as Site[],
  proposals: [] as Proposal[],
  orders: [] as Order[],
  commissions: [] as Commission[],
  entries: [] as CommissionEntry[],
  projects: [] as SalesReportRow[],
  users: [] as PortalUser[],
}

/** People whose dealership has stopped selling. */
const stopped: [dealershipId: string, name: string, phone: string][] = [
  ['D1004', 'Marlow Finch', '(602) 555-0160'],
  ['D1005', 'Tess Arden', '(602) 555-0161'],
]
for (const [id, name, phone] of stopped)
  others.users.push({
    id: `${id}-U1`,
    name,
    email: sample.emailFor(name),
    phone,
    role: 'Dealer',
    modified: '2026-08-14T10:20:00',
    status: 'Inactive',
  })

const selling = dealerships.filter((dealership) => teams[dealership.id])
selling.forEach((dealership, d) => {
  const random = sample.seeded(700 + d)
  const pick = <T>(list: readonly T[]) => sample.pick(list, random)
  const between = (min: number, max: number) => sample.between(min, max, random)
  const daysAgo = (days: number) => {
    const date = new Date(today)
    date.setDate(date.getDate() - days)
    date.setHours(between(8, 17), between(0, 59))
    // Nothing is later than "today".
    return new Date(Math.min(date.getTime(), today.getTime() - 3_600_000)).toISOString()
  }
  const team = teams[dealership.id]
  const reps = team.slice(2)

  team.forEach((name, i) =>
    others.users.push({
      id: `${dealership.id}-U${i + 1}`,
      name,
      email: sample.emailFor(name),
      phone: `(602) 555-01${40 + d * 10 + i}`,
      role: roles[i] ?? 'Energy Consultant',
      modified: daysAgo(20 + i * 11),
      status: 'Active',
    }),
  )

  steps.forEach((step, i) => {
    const n = (d + 1) * 100 + i + 1
    const accountNumber = `C${firstAccount - 1 + n}`
    const siteNumber = `${100 + n}-${String(n).padStart(4, '0')}-01`
    const name = `${sample.firstNames[(i * 5 + d * 3) % sample.firstNames.length]} ${lastNames[(i + d * 4) % lastNames.length]}`
    const accountRep = reps[i % reps.length]
    const accepted = step !== 'Sent' && step !== 'Created'
    const type = i === 6 ? 'Add On' : i === 8 && d === 1 ? 'Service' : 'Solar'
    const panelQty = type === 'Solar' ? between(14, 36) : null
    const submitted = accepted && step !== 'Pending Submission'
    const changed = daysAgo(step === 'Approved' ? 20 + i * 2 : 1 + i)
    const unsigned = step === 'Pending Submission' && (i + d) % 2 === 0
    const commercial = i % 7 === 3
    const company = commercial ? `${name.split(' ')[1]} Holdings LLC` : null

    const site: Site = {
      siteNumber,
      accountNumber,
      name,
      address: `${between(1200, 9800)} ${pick(sample.streets)}, ${pick(sample.cities)}, AZ ${between(85003, 85396)}`,
      siteStatus: accepted ? 'Sold' : step === 'Sent' ? 'Proposal Sent' : 'Contacted',
      accountRep,
      type: commercial ? 'Commercial' : 'Residential',
      ...(company && { companyName: company }),
      utility: pick(sample.utilities),
      usageKwh: between(80, 220) * 100,
      mainService: sample.mainServices[i % sample.mainServices.length],
      lastModified: changed,
    }
    site.ratePlan = samplePlanFor(site.utility)
    others.sites.push(site)

    const proposal: Proposal = {
      proposalNumber: `${siteNumber}-01`,
      accountNumber,
      siteNumber,
      name,
      proposalName:
        type === 'Service' ? 'Service visit' : panelQty ? `${panelQty} panel system` : 'Battery add-on',
      accountRep,
      type,
      status: accepted ? 'Accepted' : step === 'Sent' ? 'Sent' : 'Created',
      designStatus: accepted ? 'Completed' : 'Requested',
      kwDc: panelQty && sample.round2(panelQty * 0.41),
      panel: panelQty ? pick(sample.panels) : null,
      panelQty,
      battery: type === 'Add On' || (type === 'Solar' && i % 2 === 0) ? pick(sample.batteries) : null,
      batteryQty: 1,
      agreement: submitted ? 'Signed' : accepted ? (unsigned ? 'Not Sent' : 'Signed') : 'Not Sent',
      utilityPacket: submitted ? 'Signed' : accepted ? (unsigned ? 'Not Sent' : 'Sent') : 'Not Sent',
      orderStatus: accepted ? (step as OrderStatus) : null,
      acceptedOn: accepted ? new Date(Date.parse(changed) - between(3, 15) * 86_400_000).toISOString() : null,
      lastModified: changed,
    }
    others.proposals.push(proposal)

    others.accounts.push({
      accountNumber,
      name,
      phone: `(480) 555-01${String((n * 3) % 100).padStart(2, '0')}`,
      email: sample.emailFor(name),
      accountRep,
      source: pick(sample.sources),
      siteCount: 1,
      company,
      title: company && 'Owner',
      proposalCount: 1,
      orderCount: accepted ? 1 : 0,
      role: 'Energy Consultant',
      referralName: null,
      createdOn: new Date(Date.parse(changed) - 40 * 86_400_000).toISOString(),
      lastModified: changed,
      status: step === 'Created' ? 'Inactive' : 'Active',
    })

    if (!accepted) return
    const order = sample.makeOrder(proposal, pick(sample.plans))
    others.orders.push(order)
    if (!submitted || step === 'Canceled') return

    const kw = proposal.kwDc ?? 0
    const net = between(15, 60) * 100
    const paid = step === 'Approved' ? net / 2 : 0
    const gross = Math.round(kw * 3100 + (proposal.battery ? 14_500 : 0)) || 4800
    const agreementNumber = `AG-${21_000 + n}`
    const about = { agreementNumber, proposalNumber: proposal.proposalNumber, accountNumber, name }
    others.commissions.push({
      ...about,
      accountRep,
      netCommission: net,
      paid,
      pending: net - paid,
      status: paid ? 'Partially Paid' : 'Pending',
      approvedOn: changed,
    })
    others.entries.push({
      ...about,
      id: `E${n}-1`,
      description: 'Commission earned',
      amount: net,
      postedOn: changed,
    })
    if (paid)
      others.entries.push({
        ...about,
        id: `E${n}-2`,
        description: 'Milestone 1 paid',
        amount: -paid,
        postedOn: new Date(Date.parse(changed) + 15 * 86_400_000).toISOString(),
      })
    others.projects.push({
      proposalNumber: proposal.proposalNumber,
      accountNumber,
      dealer: dealership.company,
      name,
      address: site.address,
      siteCompanyName: company,
      energyConsultant: accountRep,
      approvedOn: changed,
      kw,
      grossSale: gross,
      planType: order.planName,
      markup: Math.round(gross * 0.08),
      cos: Math.round(gross * 0.62),
      discount: between(0, 4) * 250,
      backCharge: 0,
      netCommission: net,
      paid,
      pending: net - paid,
    })
  })
})
