import type {
  ChecklistAnswers,
  NewProposal,
  Order,
  PlanChoice,
  Proposal,
  ProposalPlan,
  SavedProposal,
  Site,
} from '../../api/types'
import {
  formFromProposal,
  proposalFromForm,
  startingForm,
  type ProposalForm,
} from '../../features/proposals/newProposal'
import { checklistGroups } from '../../features/proposals/checklistQuestions'
import { proposalTotals } from '../../features/proposals/proposalTotals'
import { makeOrder, orders, proposals } from './dealer'
import { proposalCatalog as catalog } from './proposalCatalog'
import { standardSystemSettings, systemChoices } from './settings'

/** What the fake API keeps about a proposal. Who signs its documents comes from the site. */
export type ProposalRecord = Omit<SavedProposal, 'signers'>

/** Proposals added or changed since the page loaded, by number. The sample data itself is never edited. */
const records = new Map<string, ProposalRecord>()

export const resetProposals = () => records.clear()

export const currentProposals = (): Proposal[] => [
  ...proposals.map((p) => records.get(p.proposalNumber)?.proposal ?? p),
  ...[...records.values()]
    .map((r) => r.proposal)
    .filter((r) => !proposals.some((p) => p.proposalNumber === r.proposalNumber)),
]

/** An order starts when its proposal is accepted. */
export const currentOrders = (): Order[] =>
  currentProposals().flatMap((p) => {
    if (!p.orderStatus) return []
    const record = records.get(p.proposalNumber)
    const sample = orders.find((o) => o.proposalNumber === p.proposalNumber)
    if (!record) return sample ? [sample] : []
    return [{ ...makeOrder(p, record.plans[0]?.name ?? ''), submittedOn: record.submittedOn }]
  })

export function findProposal(proposalNumber: unknown): ProposalRecord | undefined {
  const saved = records.get(String(proposalNumber))
  if (saved) return saved
  const sample = proposals.find((p) => p.proposalNumber === proposalNumber)
  return sample && fromSample(sample)
}

export function keepProposal(record: ProposalRecord) {
  records.set(record.proposal.proposalNumber, record)
  return record
}

const round = (n: number, digits = 2) => Math.round(n * 10 ** digits) / 10 ** digits
const totalsOf = (content: NewProposal) => proposalTotals(formFromProposal(content), catalog)

const nameOf = (list: 'batteries' | 'adders' | 'mainService', id: string) =>
  catalog[list].find((i) => i.id === id)?.name ?? id

/** Everything that follows from what was filled in: the list's columns, the equipment and the production. */
export function describe(content: NewProposal) {
  const totals = totalsOf(content)
  const [battery] = content.batteries
  const items = (part: string, list: 'batteries' | 'adders' | 'mainService') =>
    content[list].map(({ id, qty }) => ({ part, name: nameOf(list, id), qty }))
  return {
    columns: {
      kwDc: totals.panels ? round(totals.kw) : null,
      panel: totals.panels ? content.panelModel : null,
      panelQty: totals.panels || null,
      battery: battery ? nameOf('batteries', battery.id) : null,
      batteryQty: content.batteries.reduce((sum, b) => sum + b.qty, 0) || null,
    },
    productionKwh: totals.kwh,
    equipment: [
      ...(totals.panels
        ? [
            { part: 'Panel', name: content.panelModel, qty: totals.panels },
            { part: 'Inverter', name: content.inverterModel, qty: 1 },
          ]
        : []),
      ...items('Battery', 'batteries'),
      ...items('Adder', 'adders'),
      ...items('Main Service', 'mainService'),
    ],
  }
}

/** Yearly rates made up for the prototype, by the plan's length in years. */
const rates: Record<number, number> = { 10: 4.9, 20: 5.9, 25: 6.9 }
const monthly = (amount: number, apr: number, months: number) => {
  const rate = apr / 1200
  return round((amount * rate) / (1 - (1 + rate) ** -months))
}

/** Up to four ways to pay, from the plans picked in Settings → System. The figures are made up. */
export function makePlans(content: NewProposal, choices: PlanChoice[]): ProposalPlan[] {
  const totals = totalsOf(content)
  const systemCost = round(totals.baseCost + totals.commission)
  const allowance = content.allowances.reduce((sum, a) => sum + a.amount, 0)
  const rebate = catalog.rebates.find((r) => r.code === content.rebateCode)?.amount ?? 0
  const specialDiscount = (content.consultantDiscount ?? 0) + (content.dealerDiscount ?? 0)
  return choices
    .map((choice, i) => ({ choice, letter: 'ABCD'[i] }))
    .filter(({ choice }) => choice.company)
    .map(({ choice, letter }) => {
      const years = Number(choice.name.match(/(\d+)-year/)?.[1] ?? 0)
      // Paid in full to Solar Topps, with a discount and no loan.
      const purchase = choice.company === 'Solar Topps'
      const promotionalDiscount = purchase ? round(systemCost * 0.05) : 0
      const grossCost = round(systemCost - promotionalDiscount)
      const incentives = round(grossCost * 0.1)
      const downPayment = content.downPayment ?? 0
      const owed = Math.max(0, grossCost + allowance - specialDiscount - rebate - downPayment)
      const loan = purchase ? null : { apr: rates[years] ?? 5.9, termMonths: (years || 20) * 12 }
      const netCost = round(grossCost + allowance - specialDiscount - rebate - incentives)
      return {
        letter,
        company: choice.company,
        name: choice.name,
        status: 'Not Sent' as const,
        systemCost,
        promotionalDiscount,
        grossCost,
        pricePerWatt: totals.kw ? round(grossCost / (totals.kw * 1000)) : null,
        kwhCost: totals.kwh ? round(netCost / (totals.kwh * 25), 3) : null,
        initialInvestment: downPayment,
        amountFinanced: loan && round(owed),
        monthlyPayment: loan && monthly(Math.max(0, owed - incentives), loan.apr, loan.termMonths),
        monthlyPaymentItcUnpaid: loan && monthly(owed, loan.apr, loan.termMonths),
        termMonths: loan?.termMonths ?? null,
        apr: loan?.apr ?? null,
        incentives,
        rebate,
        allowance,
        commission: round(totals.commission),
        specialDiscount,
        netCost,
      }
    })
}

/** Sample proposals only have what the lists show, so the rest is filled in to match. */
function fromSample(proposal: Proposal): ProposalRecord {
  const defaults = standardSystemSettings.own.residential
  const maker = ['Panasonic', 'REC'].find((m) => proposal.panel?.startsWith(m)) ?? 'Hyundai'
  const blank = startingForm(defaults, catalog, ['costBreakdown', 'payment', 'proposalName'])
  const form: ProposalForm = {
    ...blank,
    proposalName: proposal.proposalName,
    kind: proposal.type === 'Solar' ? 'solar' : proposal.type === 'Service' ? 'service' : 'addOn',
    customer: proposal.type === 'Service' ? 'existing' : '',
    panelMaker: maker,
    panelModel: systemChoices.panels[maker][0],
    arrays: proposal.panelQty
      ? [
          {
            id: 1,
            assembly: `${maker} + Tesla + Racking (sample)`,
            installType: 'Concrete Tile',
            azimuth: '180',
            pitch: '20',
            qty: String(proposal.panelQty),
          },
        ]
      : [],
    batteries: proposal.battery ? { b1: String(proposal.batteryQty ?? 1) } : {},
    lumpSum: '1500',
  }
  const content = proposalFromForm(form, form.inverterModel)
  const { equipment } = describe(content)
  const accepted = proposal.status === 'Accepted'
  const order = orders.find((o) => o.proposalNumber === proposal.proposalNumber)
  const all = makePlans(content, defaults.solarPlans)
  const [first, ...others] = all.map((plan) =>
    plan.letter === 'A' && proposal.status === 'Sent' ? { ...plan, status: 'Sent' as const } : plan,
  )
  const plans = accepted
    ? [{ ...first, name: order?.planName ?? first.name, status: 'Accepted' as const }]
    : [first, ...others]
  const everyAnswer = Object.fromEntries(
    checklistGroups(plans[0]).flatMap((g) => g.questions.map((q) => [q.id, q.options[0]])),
  ) as ChecklistAnswers

  return {
    proposal,
    content,
    plans,
    // The list's own names, so a proposal reads the same everywhere.
    equipment: equipment.map((e) =>
      e.part === 'Panel'
        ? { ...e, name: proposal.panel! }
        : e.part === 'Battery'
          ? { ...e, name: proposal.battery! }
          : e,
    ),
    productionKwh: Math.round((proposal.kwDc ?? 0) * catalog.kwhPerKw),
    checklist: {
      answers: order?.submittedOn ? { ...everyAnswer, recentPurchase: 'No' } : {},
      notes: '',
    },
    files: order?.submittedOn ? [{ name: 'utility-bill.pdf', addedOn: order.submittedOn }] : [],
    submittedOn: order?.submittedOn ?? null,
  }
}

const types = { solar: 'Solar', addOn: 'Add On', service: 'Service' } as const

/** The parts of a proposal that come from the form. Any plans no longer match it, so they go. */
export function withContent(record: ProposalRecord, content: NewProposal): ProposalRecord {
  const { columns, equipment, productionKwh } = describe(content)
  return {
    ...record,
    content,
    equipment,
    productionKwh,
    plans: [],
    proposal: {
      ...record.proposal,
      ...columns,
      proposalName:
        content.proposalName ||
        (columns.panelQty
          ? `${columns.panelQty} panel system`
          : `Proposal ${record.proposal.proposalNumber}`),
      type: types[content.kind],
      status: 'Draft',
      lastModified: new Date().toISOString(),
    },
  }
}

/** Proposal numbers follow the site's: site 130-0030-01's second is 130-0030-01-02. */
export function newRecord(site: Site, content: NewProposal): ProposalRecord {
  const { siteNumber, accountNumber, name, accountRep } = site
  const next = currentProposals().filter((p) => p.siteNumber === siteNumber).length + 1
  const blank: Proposal = {
    proposalNumber: `${siteNumber}-${String(next).padStart(2, '0')}`,
    accountNumber,
    siteNumber,
    name,
    proposalName: '',
    accountRep,
    type: 'Solar',
    status: 'Draft',
    designStatus: 'Draft',
    kwDc: null,
    panel: null,
    panelQty: null,
    battery: null,
    batteryQty: null,
    agreement: 'Not Sent',
    utilityPacket: 'Not Sent',
    orderStatus: null,
    acceptedOn: null,
    lastModified: '',
  }
  return withContent(
    {
      proposal: blank,
      content,
      plans: [],
      equipment: [],
      productionKwh: 0,
      checklist: { answers: {}, notes: '' },
      files: [],
      submittedOn: null,
    },
    content,
  )
}
