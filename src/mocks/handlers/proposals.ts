import { http, HttpResponse } from 'msw'
import type {
  Checklist,
  NewProposal,
  PlanChoice,
  ProposalDocument,
  ProposalPlan,
  SavedProposal,
  Site,
} from '../../api/types'
// The same rules the page follows, so an old tab can't skip a step.
import {
  canGeneratePlans,
  canSubmitOrder,
  isOpen,
  orderWithDealer,
} from '../../features/proposals/savedProposal'
import { orderDetail } from '../data/orderDetail'
import { proposalCatalog } from '../data/proposalCatalog'
import {
  currentOrders,
  currentProposals,
  findProposal,
  joinNotes,
  keepProposal,
  makePlans,
  newRecord,
  withContent,
  type ProposalRecord,
} from '../data/proposalStore'
import { addActivity, addNote, detailsOf, findAccount, findSite } from './dealer'
import { savedSystemSettings } from './settings'

const answer = (record: ProposalRecord, status = 200) => {
  const { accountNumber, siteNumber } = record.proposal
  const email = findAccount(accountNumber)?.email ?? ''
  const details = detailsOf(findSite(siteNumber)!)
  const saved: SavedProposal = {
    ...record,
    signers: {
      agreement: details.installationAgreement.signeeEmail || email,
      utilityPacket: details.utilityPacket.signeeEmail || email,
    },
  }
  return HttpResponse.json(saved, { status })
}

const now = () => new Date().toISOString()
const documentNames = { agreement: 'Installation agreement', utilityPacket: 'Utility packet' }
const kindOf = (site: Site) => (site.type === 'Commercial' ? 'commercial' : 'residential')

/** In order of their letters. A proposal is only "Sent" while one of its plans is. */
const withPlans = (record: ProposalRecord, plans: ProposalPlan[]): ProposalRecord => ({
  ...record,
  plans: plans.toSorted((a, b) => a.letter.localeCompare(b.letter)),
  proposal: { ...record.proposal, status: plans.some((p) => p.status === 'Sent') ? 'Sent' : 'Created' },
})

interface Change {
  /** Left out when the change isn't allowed right now. */
  record?: ProposalRecord
  /** For the account's activity, after the proposal's number. */
  activity: string
}

/** One thing that can be done to a proposal. Answers with the proposal as it is afterwards. */
const action = <T>(path: string, change: (record: ProposalRecord, sent: T) => Change) =>
  http.post(`/api/proposals/:proposalNumber/${path}`, async ({ params, request }) => {
    const before = findProposal(params.proposalNumber)
    if (!before) return new HttpResponse(null, { status: 404 })
    const { record, activity } = change(before, (await request.json()) as T)
    if (!record) return new HttpResponse(null, { status: 409 })
    keepProposal({ ...record, proposal: { ...record.proposal, lastModified: now() } })
    addActivity(
      findAccount(record.proposal.accountNumber)!,
      `Proposal ${record.proposal.proposalNumber} ${activity}`,
    )
    return answer(findProposal(params.proposalNumber)!)
  })

/** Add Proposal and the saved proposal's page (see src/api/proposals.ts). Changes last until the page reloads. */
export const proposalHandlers = [
  http.get('/api/proposals', () => HttpResponse.json(currentProposals())),
  http.get('/api/orders', () => HttpResponse.json(currentOrders())),
  http.get('/api/orders/:proposalNumber', ({ params }) => {
    const order = currentOrders().find((o) => o.proposalNumber === params.proposalNumber)
    const record = findProposal(params.proposalNumber)
    return order?.submittedOn && record
      ? HttpResponse.json(orderDetail(order, record))
      : new HttpResponse(null, { status: 404 })
  }),
  http.get('/api/proposal-catalog', () => HttpResponse.json(proposalCatalog)),
  http.get('/api/proposals/:proposalNumber', ({ params }) => {
    const record = findProposal(params.proposalNumber)
    return record ? answer(record) : new HttpResponse(null, { status: 404 })
  }),
  http.post('/api/accounts/:accountNumber/sites/:siteNumber/proposals', async ({ params, request }) => {
    const site = findSite(String(params.siteNumber))
    const account = findAccount(params.accountNumber)
    if (!account || site?.accountNumber !== account.accountNumber)
      return new HttpResponse(null, { status: 404 })
    const sent = (await request.json()) as NewProposal
    const { proposal } = keepProposal(newRecord(site, sent))
    addActivity(account, `Proposal ${proposal.proposalNumber} created`)
    addNote(account, sent.note, proposal.proposalNumber)
    return HttpResponse.json(proposal, { status: 201 })
  }),

  action<NewProposal>('content', (record, content) => {
    if (!isOpen(record.proposal)) return { activity: '' }
    addNote(findAccount(record.proposal.accountNumber)!, content.note, record.proposal.proposalNumber)
    return { record: withContent(record, content), activity: 'changed' }
  }),
  action<{ note: string }>('note', (record, { note }) => {
    addNote(findAccount(record.proposal.accountNumber)!, note, record.proposal.proposalNumber)
    return {
      record: { ...record, content: { ...record.content, note: joinNotes(record.content.note, note) } },
      activity: 'note added',
    }
  }),
  action<{ plan: string; choice: PlanChoice }>('plan', (record, { plan, choice }) => {
    const [made] = makePlans(record.content, [choice], [plan])
    return {
      record:
        isOpen(record.proposal) && record.plans.length && made
          ? withPlans(record, [...record.plans.filter((p) => p.letter !== plan), made])
          : undefined,
      activity: `plan ${plan} changed`,
    }
  }),
  action<{ plan: string }>('remove-plan', (record, { plan }) => ({
    // Plan A stays: it's the one with credit checks.
    record:
      isOpen(record.proposal) && plan !== 'A'
        ? withPlans(
            record,
            record.plans.filter((p) => p.letter !== plan),
          )
        : undefined,
    activity: `plan ${plan} removed`,
  })),
  action('plans', (record) => {
    const { proposal, content } = record
    if (!canGeneratePlans(record)) return { activity: '' }
    const defaults = savedSystemSettings().own[kindOf(findSite(proposal.siteNumber)!)]
    const choices = proposal.type === 'Solar' ? defaults.solarPlans : defaults.addOnPlans
    return {
      record: { ...record, plans: makePlans(content, choices), proposal: { ...proposal, status: 'Created' } },
      activity: 'plans generated',
    }
  }),
  action<{ plan: string }>('send', (record, { plan }) => ({
    record:
      isOpen(record.proposal) && record.plans.length
        ? {
            ...record,
            plans: record.plans.map((p) => (p.letter === plan ? { ...p, status: 'Sent' } : p)),
            proposal: { ...record.proposal, status: 'Sent' },
          }
        : undefined,
    activity: `plan ${plan} sent`,
  })),
  action<{ plan: string }>('accept', (record, { plan }) => {
    const picked = record.plans.find((p) => p.letter === plan)
    return {
      record:
        isOpen(record.proposal) && picked
          ? {
              ...record,
              plans: [{ ...picked, status: 'Accepted' }],
              proposal: {
                ...record.proposal,
                status: 'Accepted',
                acceptedOn: now(),
                orderStatus: 'Pending Submission',
              },
            }
          : undefined,
      activity: `accepted, plan ${plan}`,
    }
  }),
  action<{ document: ProposalDocument }>('documents', (record, { document }) => ({
    record:
      record.proposal.status === 'Accepted' && record.proposal[document] !== 'Signed'
        ? { ...record, proposal: { ...record.proposal, [document]: 'Sent' } }
        : undefined,
    activity: `${documentNames[document].toLowerCase()} sent`,
  })),
  action<Checklist>('checklist', (record, checklist) => ({
    record: orderWithDealer(record.proposal) ? { ...record, checklist } : undefined,
    activity: 'order checklist saved',
  })),
  action<{ files: string[] }>('files', (record, { files }) => ({
    record: {
      ...record,
      files: [...record.files, ...files.map((name) => ({ name, addedOn: now() }))],
    },
    activity: 'order documents uploaded',
  })),
  action('submit', (record) => ({
    record: canSubmitOrder(record)
      ? {
          ...record,
          submittedOn: now(),
          proposal: { ...record.proposal, orderStatus: 'Submitted' },
        }
      : undefined,
    activity: 'order submitted',
  })),
  action('cancel', (record) => ({
    record:
      record.proposal.status === 'Canceled'
        ? undefined
        : {
            ...record,
            proposal: { ...record.proposal, status: 'Canceled', designStatus: 'Invalid', orderStatus: null },
          },
    activity: 'canceled',
  })),
]
