import { http, HttpResponse } from 'msw'
import type {
  AccountFile,
  CustomerProposal,
  NewFiles,
  NewProposal,
  OrderFix,
  PlanChoice,
  PlanShare,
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
  hasCreditCheck,
  isOpen,
  orderWithDealer,
} from '../../features/proposals/savedProposal'
import { readyToCheckAgain, reasonOf, type FixAction } from '../../features/orders/fixReasons'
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
  fromFields,
  newRecord,
  regenerate,
  setHidden,
  withContent,
  type ProposalRecord,
} from '../data/proposalStore'
import { onSite } from '../../features/accounts/accountSites'
import { addActivity, addFiles, author, detailsOf, filesOf, findAccount, findSite } from './dealer'
import { utilitiesFor } from '../data/utilities'
import { savedBranding, savedDealerInfo, savedSystemSettings } from './settings'

/** What's on file for the proposal's site. */
const siteFilesOf = ({ proposal }: Pick<ProposalRecord, 'proposal'>) =>
  filesOf(proposal.accountNumber).filter(onSite(proposal.siteNumber))

const linksTo = (files: AccountFile[], ids: string[]) =>
  Object.fromEntries(files.map((f) => [f.id, ids.includes(f.id)]))

const answer = ({ fileLinks = {}, ...record }: ProposalRecord, status = 200) => {
  const { accountNumber, siteNumber } = record.proposal
  const siteFiles = siteFilesOf(record)
  const email = findAccount(accountNumber)?.email ?? ''
  const details = detailsOf(findSite(siteNumber)!)
  const saved: SavedProposal = {
    ...record,
    // Utility bills are part of it unless they were taken off.
    files: siteFiles.filter((f) => fileLinks[f.id] ?? f.type === 'Utility'),
    siteFiles,
    acceptedForSite: acceptedBeside(record).map((p) => p.proposalNumber),
    signers: {
      agreement: details.installationAgreement.signeeEmails[0] ?? email,
      utilityPacket: details.utilityPacket.signeeEmails[0] ?? email,
    },
    fixes: findOrder(record.proposal.proposalNumber)?.fixes ?? [],
  }
  return HttpResponse.json(saved, { status })
}

const now = () => new Date().toISOString()

/** Checks off what the office sent the order back for, or opens it again. */
function setFixed({ proposal }: ProposalRecord, which: (fix: OrderFix) => boolean, done = true) {
  const order = findOrder(proposal.proposalNumber)
  if (order?.orderStatus !== 'Attention Required' || !order.fixes.some(which)) return false
  const work = workOf(order)
  keepWork(order.proposalNumber, {
    ...work,
    fixes: work.fixes.map((f) => (which(f) ? { ...f, done: done ? { by: author(), on: now() } : null } : f)),
  })
  return true
}
const asksFor = (action: FixAction) => (fix: OrderFix) => reasonOf(fix.reason)?.action === action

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

/** One plan as the customer sees it. */
export function customerProposal(record: ProposalRecord, letter: string): CustomerProposal | undefined {
  const { proposal, content, breakdown, equipment, productionKwh } = fromFields(record)
  // A link that was shared still opens its plan after another was accepted.
  const found = [...record.plans, ...record.otherPlans].find((p) => p.letter === letter)
  const site = findSite(proposal.siteNumber)
  if (!found || !site) return undefined
  // These two are the dealer's own business.
  const { commission: _commission, status: _status, ...plan } = found
  const details = detailsOf(site)
  const dealer = savedDealerInfo()
  const { logo, primaryColor, secondaryColor, background } = savedBranding()
  const utility = utilitiesFor(details.state, details.zip).find((u) => u.name === site.utility)
  const years = (covers: string, itemId?: string) =>
    breakdown.equipmentWarranty.find((w) => w.covers === covers && w.itemId === itemId)?.years ?? null
  const kinds = { batteries: 'Battery', adders: 'Extra', mainService: 'Main Service' } as const
  return {
    proposalNumber: proposal.proposalNumber,
    proposalName: content.show.includes('proposalName') ? proposal.proposalName : null,
    kind: content.kind,
    date: proposal.lastModified,
    customer: { name: proposal.name, address: site.address, utility: site.utility },
    dealer: { company: dealer.nameInProposal, consultant: proposal.accountRep, phone: dealer.phone },
    look: {
      logo,
      primaryColor: primaryColor.picked,
      secondaryColor: secondaryColor.picked,
      background: background[kindOf(site)][content.kind === 'solar' ? 'solar' : 'addOn'].picked,
    },
    plan,
    system: {
      kw: breakdown.arrays.reduce((sum, a) => sum + a.kw, 0),
      productionKwh,
      usageKwh: site.usageKwh,
      pricePerKwh: utility?.pricePerKwh ?? 0.15,
      arrays: breakdown.arrays.map(({ qty, orientation }) => ({ qty, orientation })),
      image: content.designImage ?? null,
      location: content.designLocation ?? null,
    },
    equipment: [
      ...equipment
        .filter((e) => e.part === 'Panel' || e.part === 'Inverter')
        .map((e) => ({
          type: e.part,
          name: e.name,
          maker: e.part === 'Panel' ? content.panelMaker : content.inverterMaker,
          qty: e.qty,
          warrantyYears: years(e.part),
        })),
      ...(['batteries', 'adders', 'mainService'] as const).flatMap((list) =>
        breakdown[list].map((item) => ({
          type: kinds[list],
          name: item.name,
          // The others have a unit or a type there.
          maker: list === 'batteries' ? item.detail : '',
          qty: item.qty,
          warrantyYears: list === 'batteries' ? years('Battery', item.id) : null,
        })),
      ),
    ],
    warranties: breakdown.installerWarranty.map(({ covers, years: length }) => ({ covers, years: length })),
    show: content.show,
  }
}

interface Change {
  /** Left out when the change isn't allowed right now. */
  record?: ProposalRecord
  /** For the account's activity, after the proposal's number. */
  activity: string
}

/** The site's other accepted proposals. */
const acceptedBeside = ({ proposal }: ProposalRecord) =>
  currentProposals().filter(
    (p) =>
      p.siteNumber === proposal.siteNumber &&
      p.status === 'Accepted' &&
      p.proposalNumber !== proposal.proposalNumber,
  )

const canceled = (record: ProposalRecord): ProposalRecord => ({
  ...record,
  proposal: { ...record.proposal, status: 'Canceled', designStatus: 'Invalid', orderStatus: null },
})
const canceledText = (told: boolean) => (told ? 'canceled, and the customer was emailed' : 'canceled')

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
  http.get('/api/proposals/:proposalNumber/customer/:plan', ({ params }) => {
    const record = findProposal(params.proposalNumber)
    const seen = record && customerProposal(record, String(params.plan))
    return seen ? HttpResponse.json(seen) : new HttpResponse(null, { status: 404 })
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
    const { fileIds, ...sent } = (await request.json()) as NewProposal & { fileIds?: string[] }
    const record = newRecord(site, sent)
    const { proposal } = keepProposal(
      fileIds ? { ...record, fileLinks: linksTo(siteFilesOf(record), fileIds) } : record,
    )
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
  action<{ plan: string; share: PlanShare }>('share', (record, { plan, share: { email, text } }) => ({
    record:
      isOpen(record.proposal) &&
      record.plans.some((p) => p.letter === plan) &&
      (email?.to.length || text?.to.length)
        ? {
            ...record,
            plans: record.plans.map((p) => (p.letter === plan ? { ...p, status: 'Sent' } : p)),
            proposal: { ...record.proposal, status: 'Sent' },
          }
        : undefined,
    activity: `plan ${plan} shared by ${[email && 'email', text && 'text'].filter(Boolean).join(' and ')}`,
  })),
  action<{ plan: string; cancelOther?: boolean; tellCustomer?: boolean }>('accept', (record, sent) => {
    const { plan, cancelOther, tellCustomer = false } = sent
    const picked = record.plans.find((p) => p.letter === plan)
    if (cancelOther && isOpen(record.proposal) && picked)
      for (const other of acceptedBeside(record)) {
        keepProposal(canceled(findProposal(other.proposalNumber)!))
        addActivity(
          findAccount(other.accountNumber)!,
          `Proposal ${other.proposalNumber} ${canceledText(tellCustomer)}`,
        )
      }
    // What was accepted is what the page showed.
    const shown = fromFields(record)
    return {
      record:
        isOpen(record.proposal) && picked
          ? {
              ...shown,
              plans: [{ ...picked, status: 'Accepted' }],
              removedPlans: [],
              otherPlans: record.plans.filter((p) => p !== picked),
              proposal: {
                ...shown.proposal,
                status: 'Accepted',
                acceptedOn: now(),
                orderStatus: 'Pending Submission',
              },
            }
          : undefined,
      activity: `accepted, plan ${plan}`,
    }
  }),
  action<{ document: ProposalDocument }>('documents', (record, { document }) => {
    // One that was signed by the wrong person goes out again.
    const fixing = setFixed(record, asksFor(document))
    return {
      record:
        record.proposal.status === 'Accepted' && (fixing || record.proposal[document] !== 'Signed')
          ? { ...record, proposal: { ...record.proposal, [document]: 'Sent' } }
          : undefined,
      activity: `${documentNames[document].toLowerCase()} sent`,
    }
  }),
  action<{ files: NewFiles['files'] }>('files', (record, { files }) => {
    const { accountNumber, siteNumber, status } = record.proposal
    if (status === 'Canceled') return { activity: '' }
    const added = addFiles(accountNumber, { siteNumber, files })
    if (files.some((f) => f.utility)) setFixed(record, asksFor('bill'))
    return {
      record: {
        ...record,
        fileLinks: { ...record.fileLinks, ...Object.fromEntries(added.map((f) => [f.id, true])) },
      },
      activity: files.length > 1 ? `${files.length} files added` : `file ${files[0].name} added`,
    }
  }),
  action<{ ids: string[] }>('link-files', (record, { ids }) => {
    const { proposal, fileLinks = {} } = record
    const all = siteFilesOf(record)
    // Nothing comes off an order the office has.
    const kept =
      isOpen(proposal) ||
      orderWithDealer(proposal) ||
      all.every((f) => !(fileLinks[f.id] ?? f.type === 'Utility') || ids.includes(f.id))
    return {
      record:
        proposal.status !== 'Canceled' && kept ? { ...record, fileLinks: linksTo(all, ids) } : undefined,
      activity: 'linked files changed',
    }
  }),
  action<{ note: string }>('notes', (record, { note }) => ({
    record:
      record.proposal.status === 'Accepted' && note.trim()
        ? {
            ...record,
            orderNotes: [
              ...record.orderNotes,
              { id: crypto.randomUUID(), note: note.trim(), by: author(), on: now() },
            ],
          }
        : undefined,
    activity: 'order note added',
  })),
  action<{ note: string }>('order-note', (record, { note }) => ({
    // Once the office has the order, its notes stay.
    record:
      record.proposal.orderStatus === 'Pending Submission'
        ? {
            ...record,
            orderNotes: note.trim()
              ? [{ id: crypto.randomUUID(), note: note.trim(), by: author(), on: now() }]
              : [],
          }
        : undefined,
    activity: 'order note saved',
  })),
  action<{ id: string; done: boolean }>('fixed', (record, { id, done }) => ({
    record: setFixed(record, (f) => f.id === id, done) ? record : undefined,
    activity: done ? 'order fix done' : 'order fix opened again',
  })),
  action('submit', (record) => {
    if (!orderWithDealer(record.proposal)) return { activity: '' }
    const { proposalNumber, orderStatus } = record.proposal
    // An order that was sent back returns to whoever was reviewing it.
    const again = orderStatus === 'Attention Required'
    const work = workOf(findOrder(proposalNumber)!)
    keepWork(proposalNumber, {
      ...work,
      review: again ? readyToCheckAgain(withoutDecision(work.review), work.fixes) : noAnswers,
      history: [
        ...work.history,
        { activity: again ? 'Order submitted again' : 'Order submitted', on: now(), by: author() },
      ],
    })
    return {
      record: {
        ...record,
        submittedOn: now(),
        // The window it's first submitted from says what approval takes.
        acknowledgement: record.acknowledgement ?? { by: author(), on: now() },
        proposal: { ...record.proposal, orderStatus: again ? 'Under Review' : 'Pending Review' },
      },
      activity: again ? 'order submitted again' : 'order submitted',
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
  action<{ tellCustomer?: boolean }>('cancel', (record, { tellCustomer = false }) => ({
    record: record.proposal.status === 'Canceled' ? undefined : canceled(record),
    activity: canceledText(tellCustomer),
  })),
  action('credit-check', (record) => {
    const planA = record.plans.find((p) => p.letter === 'A')
    if (!planA || !hasCreditCheck(planA) || record.proposal.status === 'Canceled') return { activity: '' }
    return {
      record: {
        ...record,
        credit: {
          company: planA.company,
          status: 'Application Sent',
          limit: null,
          expiresOn: null,
          updatedOn: now(),
        },
      },
      activity: `credit application sent for ${planA.company}`,
    }
  }),
]
