import type {
  DesignRequest,
  DesignRequestStatus,
  NewDesignRequest,
  OrderEvent,
  ProposalSystem,
  Site,
  SiteDesignRequest,
} from '../../api/types'
import { isKept } from './deletedSites'
import { every } from './everyDealer'
import { today } from './today'

/** A request, what was asked for, and what has happened to it. */
export interface KeptRequest {
  request: DesignRequest
  form: NewDesignRequest
  history: OrderEvent[]
}

const daysAgo = (days: number, hour: number) => {
  const date = new Date(today)
  date.setDate(date.getDate() - days)
  date.setHours(hour, (days * 17) % 60)
  return date.toISOString()
}

/** The form with the first choice ticked in each group, as the dealer's form starts. */
const sampleForm = (site: Site, system: ProposalSystem, qty: number, notes: string): NewDesignRequest => ({
  siteNumber: site.siteNumber,
  system,
  panels: system === 'Battery Only' ? [] : ['REC'],
  panelQty: system === 'Battery Only' ? null : qty,
  desiredOffset: system === 'Battery Only' ? null : 100,
  inverters: system === 'Battery Only' ? [] : ['Enphase'],
  batteries: system === 'Solar Only' ? [] : ['Tesla'],
  batteryQty: system === 'Solar Only' ? null : 1,
  expansionPackQty: null,
  batteryLocations: system === 'Solar Only' ? [] : ['Garage'],
  mainService: site.mainService,
  notes,
  attachments: [],
})

interface Sample {
  status: DesignRequestStatus
  /** For a proposal that is already there, instead of a new one. */
  existing?: boolean
  system: ProposalSystem
  qty: number
  notes: string
  /** Days before today it was sent. */
  sent: number
  designer?: string
}

/** In the order they are given a site: the sample dealership's first, then the others'. */
const samples: Sample[] = [
  {
    status: 'New',
    system: 'Solar + Battery',
    qty: 24,
    notes: 'Keep the panels off the front roof.',
    sent: 1,
  },
  { status: 'New', system: 'Solar Only', qty: 18, notes: '', sent: 2 },
  {
    status: 'New',
    existing: true,
    system: 'Solar + Battery',
    qty: 30,
    notes: 'Please add a battery to the current design.',
    sent: 4,
  },
  {
    status: 'In Progress',
    system: 'Solar Only',
    qty: 22,
    notes: 'There is a tree on the west side.',
    sent: 5,
    designer: 'Bennett Shaw',
  },
  {
    status: 'In Progress',
    existing: true,
    system: 'Battery Only',
    qty: 0,
    notes: 'Battery in the garage, next to the panel.',
    sent: 6,
    designer: 'Olive Porter',
  },
  {
    status: 'Completed',
    existing: true,
    system: 'Solar Only',
    qty: 26,
    notes: '',
    sent: 12,
    designer: 'Olive Porter',
  },
  {
    status: 'Completed',
    existing: true,
    system: 'Solar + Battery',
    qty: 28,
    notes: 'The homeowner wants full backup.',
    sent: 18,
    designer: 'Farah Linden',
  },
  { status: 'Canceled', system: 'Solar Only', qty: 16, notes: '', sent: 21 },
]

/** "101-0001-01" and 1 make "101-0001-01-001". */
const numbered = (siteNumber: string, n: number) => `${siteNumber}-${String(n).padStart(3, '0')}`

/** Made-up requests about the sample accounts' own sites, so what they show is on the account too. */
function sampleRequests(): KeptRequest[] {
  const step = Math.floor(every.sites.length / samples.length)
  return samples.map((sample, i) => {
    const near = every.sites.slice(i * step)
    const proposalFor = (s: Site) => every.proposals.find((p) => p.siteNumber === s.siteNumber)
    const site = (sample.existing && near.find(proposalFor)) || near[0]
    const sentOn = daysAgo(sample.sent, 15)
    const startedOn = sample.designer ? daysAgo(sample.sent - 1, 9) : null
    const completedOn =
      sample.status === 'Completed' || sample.status === 'Canceled' ? daysAgo(sample.sent - 2, 11) : null
    const history: OrderEvent[] = [{ activity: 'Design request sent', on: sentOn, by: site.accountRep }]
    if (startedOn) history.push({ activity: 'Design started', on: startedOn, by: sample.designer! })
    if (completedOn)
      history.push({
        activity: sample.status === 'Completed' ? 'Design completed' : 'Design request canceled',
        on: completedOn,
        by: sample.designer ?? 'Farah Linden',
      })
    return {
      request: {
        requestNumber: numbered(site.siteNumber, 1),
        type: sample.existing ? 'Existing Proposal' : 'New Proposal',
        proposalNumber: sample.existing ? proposalFor(site)!.proposalNumber : null,
        requestedOn: sentOn,
        accountRep: site.accountRep,
        status: sample.status,
        startedOn,
        completedOn,
        designer: sample.designer ?? null,
      },
      form: sampleForm(site, sample.system, sample.qty, sample.notes),
      history,
    }
  })
}

let kept = sampleRequests()

/** Puts the requests back as they were, between tests. */
export const resetDesignRequests = () => void (kept = sampleRequests())

export const designRequests = () => kept.filter((r) => isKept(r.form))
/** Those about these sites, as their account lists them. */
export const designRequestsOf = (sites: readonly Site[]): SiteDesignRequest[] =>
  designRequests()
    .filter(({ form }) => sites.some((s) => s.siteNumber === form.siteNumber))
    .map(({ request, form }) => ({ ...request, siteNumber: form.siteNumber }))
export const findDesignRequest = (requestNumber: unknown) =>
  kept.find((r) => r.request.requestNumber === requestNumber)

/** What the dealer's Design Request form sent. It waits under New. */
export function addDesignRequest(site: Site, form: NewDesignRequest, by: string) {
  const sentOn = new Date().toISOString()
  const earlier = kept.filter((r) => r.form.siteNumber === site.siteNumber).length
  const request: DesignRequest = {
    requestNumber: numbered(site.siteNumber, earlier + 1),
    type: 'New Proposal',
    proposalNumber: null,
    requestedOn: sentOn,
    accountRep: site.accountRep,
    status: 'New',
    startedOn: null,
    completedOn: null,
    designer: null,
  }
  kept = [...kept, { request, form, history: [{ activity: 'Design request sent', on: sentOn, by }] }]
}

/** Changes a request and adds what happened to its history. */
export function changeDesignRequest(
  { request, form, history }: KeptRequest,
  change: Partial<DesignRequest>,
  activity: string,
  by: string,
) {
  const next = {
    request: { ...request, ...change },
    form,
    history: [...history, { activity, on: new Date().toISOString(), by }],
  }
  kept = kept.map((r) => (r.request.requestNumber === request.requestNumber ? next : r))
}
