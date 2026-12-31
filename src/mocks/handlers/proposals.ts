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
  canAddPlan,
  canGeneratePlans,
  canRemovePlan,
  canSubmitOrder,
  isOpen,
  orderWithDealer,
} from '../../features/proposals/savedProposal'
import { noAnswers, withoutDecision } from '../../features/orders/orderReview'
import { orderDetail } from '../data/orderDetail'
import { keepWork, workOf } from '../data/orderWork'
import { signedInUser } from '../../features/auth/signedInUser'
import { changeDesignRequest, designRequests } from '../data/designRequests'
import { proposalCatalog } from '../data/proposalCatalog'
import {
  currentOrders,
  currentProposals,
  findOrder,
  findProposal,
  keepProposal,
  makePlans,
  newRecord,
  regenerate,
  setHidden,
  withContent,
  type ProposalRecord,
} from '../data/proposalStore'
import { addActivity, author, detailsOf, findAccount, findSite } from './dealer'
import { savedSystemSettings } from './settings'

const answer = (record: ProposalRecord, status = 200) => {
  const { accountNumber, siteNumber } = record.proposal
  const email = findAccount(accountNumber)?.email ?? ''
  const details = detailsOf(findSite(siteNumber)!)
  const saved: SavedProposal = {
    ...record,
    signers: {
      agreement: details.installationAgreement.signeeEmails[0] ?? email,
      utilityPacket: details.utilityPacket.signeeEmails[0] ?? email,
    },
  }
  return HttpResponse.json(saved, { status })
}

const now = () => new Date().toISOString()
const documentNames = { agreement: 'Installation agreement', utilityPacket: 'Utility packet' }
const kindOf = (site: Site) => (site.type === 'Commercial' ? 'commercial' : 'residential')

/** In order of their letters. A proposal is only "Sent" while one of its plans is. */
const withPlans = (
  record: ProposalRecord,
  plans: ProposalPlan[],
  removedPlans = record.removedPlans,
): ProposalRecord => ({
  ...record,
  plans: plans.toSorted((a, b) => a.letter.localeCompare(b.letter)),
  removedPlans,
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
    const order = findOrder(params.proposalNumber)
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
  http.post('/api/proposals/hidden', async ({ request }) => {
    if (signedInUser().role === 'DRM') return new HttpResponse(null, { status: 403 })
    const sent = (await request.json()) as { proposalNumbers: string[]; hidden: boolean }
    const found = sent.proposalNumbers.flatMap((number) => findProposal(number)?.proposal ?? [])
    if (found.length < sent.proposalNumbers.length) return new HttpResponse(null, { status: 404 })
    // All of them or none.
    if (sent.hidden && found.some((p) => p.status === 'Accepted'))
      return new HttpResponse(null, { status: 409 })
    for (const { proposalNumber, accountNumber } of found) {
      setHidden(proposalNumber, sent.hidden)
      addActivity(
        findAccount(accountNumber)!,
        `Proposal ${proposalNumber} ${sent.hidden ? 'hidden' : 'shown again'}`,
      )
    }
    return new HttpResponse(null, { status: 204 })
  }),
  http.post('/api/accounts/:accountNumber/sites/:siteNumber/proposals', async ({ params, request }) => {
    const site = findSite(String(params.siteNumber))
    const account = findAccount(params.accountNumber)
    if (!account || site?.accountNumber !== account.accountNumber)
      return new HttpResponse(null, { status: 404 })
    const sent = (await request.json()) as NewProposal
    const { proposal } = keepProposal(newRecord(site, sent))
    addActivity(account, `Proposal ${proposal.proposalNumber} created`)
    return HttpResponse.json(proposal, { status: 201 })
  }),

  action<NewProposal>('content', (record, content) => {
    if (!isOpen(record.proposal)) return { activity: '' }
    return { record: withContent(record, content), activity: 'changed' }
  }),
  action<{ plan: string; choice: PlanChoice }>('plan', (record, { plan, choice }) => {
    const [made] = makePlans(record.content, [choice], [plan])
    return {
      record:
        isOpen(record.proposal) && record.plans.length && made
          ? withPlans(
              record,
              [...record.plans.filter((p) => p.letter !== plan), made],
              record.removedPlans.filter((p) => p.letter !== plan),
            )
          : undefined,
      activity: `plan ${plan} changed`,
    }
  }),
  action<{ plan: string }>('remove-plan', (record, { plan }) => {
    const gone = record.plans.find((p) => p.letter === plan)
    return {
      record:
        isOpen(record.proposal) && gone && canRemovePlan(gone)
          ? withPlans(
              record,
              record.plans.filter((p) => p !== gone),
              [...record.removedPlans, gone],
            )
          : undefined,
      activity: `plan ${plan} removed`,
    }
  }),
  action('hide-plans', (record) => ({
    record: isOpen(record.proposal)
      ? withPlans(
          record,
          record.plans.filter((p) => !canRemovePlan(p)),
          [...record.removedPlans, ...record.plans.filter(canRemovePlan)],
        )
      : undefined,
    activity: 'plans hidden',
  })),
  action('show-plans', (record) => ({
    record: isOpen(record.proposal)
      ? withPlans(record, [...record.plans, ...record.removedPlans], [])
      : undefined,
    activity: 'plans shown',
  })),
  action<{ plan: string }>('restore-plan', (record, { plan }) => {
    const back = record.removedPlans.find((p) => p.letter === plan)
    return {
      record:
        isOpen(record.proposal) && back && canAddPlan(plan, record.plans)
          ? withPlans(
              record,
              [...record.plans, back],
              record.removedPlans.filter((p) => p !== back),
            )
          : undefined,
      activity: `plan ${plan} added back`,
    }
  }),
  action('plans', (record) => {
    const { proposal } = record
    if (!canGeneratePlans(record)) return { activity: '' }
    const defaults = savedSystemSettings().own[kindOf(findSite(proposal.siteNumber)!)]
    const choices = proposal.type === 'Solar' ? defaults.solarPlans : defaults.addOnPlans
    return {
      record: { ...record, ...regenerate(record, choices), proposal: { ...proposal, status: 'Created' } },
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
              removedPlans: [],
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
  action('submit', (record) => {
    if (!canSubmitOrder(record)) return { activity: '' }
    const { proposalNumber, orderStatus } = record.proposal
    // An order that was sent back returns to whoever was reviewing it.
    const again = orderStatus === 'Attention Required'
    const work = workOf(findOrder(proposalNumber)!)
    keepWork(proposalNumber, {
      ...work,
      review: again ? withoutDecision(work.review) : noAnswers,
      history: [
        ...work.history,
        { activity: again ? 'Order submitted again' : 'Order submitted', on: now(), by: author() },
      ],
    })
    return {
      record: {
        ...record,
        submittedOn: now(),
        proposal: { ...record.proposal, orderStatus: again ? 'Under Review' : 'Pending Review' },
      },
      activity: 'order submitted',
    }
  }),
  action('design-complete', (record) => {
    const { proposal } = record
    const allowed =
      signedInUser().role !== 'Dealer' &&
      proposal.status !== 'Canceled' &&
      proposal.designStatus !== 'Completed'
    if (!allowed) return { activity: '' }
    // The dealer's request for it, if there is one, is answered too.
    for (const kept of designRequests())
      if (
        kept.request.proposalNumber === proposal.proposalNumber &&
        (kept.request.status === 'New' || kept.request.status === 'In Progress')
      )
        changeDesignRequest(kept, { status: 'Completed', completedOn: now() }, 'Design completed', author())
    return {
      record: { ...record, proposal: { ...proposal, designStatus: 'Completed' } },
      activity: 'design completed',
    }
  }),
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
