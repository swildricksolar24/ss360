import type {
  ChecklistAnswers,
  NewProposal,
  Order,
  PlanChoice,
  Proposal,
  ProposalBreakdown,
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
import { hasCreditCheck, isOpen } from '../../features/proposals/savedProposal'
import { checklistGroups } from '../../features/proposals/checklistQuestions'
import { powerOutput } from '../../features/proposals/backfeed'
import { arrayTotals, inverterSize, proposalTotals } from '../../features/proposals/proposalTotals'
import { warrantyTypeName, type Warranty } from '../../features/proposals/warranties'
import { makeOrder, officeColumns } from './dealer'
import { isKept } from './deletedSites'
import { isMine } from './dealerships'
import { every } from './everyDealer'
import { resetWork, workOf } from './orderWork'
import { proposalCatalog as catalog } from './proposalCatalog'
import { standardSystemSettings, systemChoices } from './settings'

interface PlanPick {
  letter: string
  choice: PlanChoice
  removed: boolean
}

/** What the fake API keeps about a proposal. Who signs its documents comes from the site. */
export type ProposalRecord = Omit<SavedProposal, 'signers' | 'acceptedForSite'> & {
  /** How the plans were set up when a new price cleared them, for the next ones. */
  planPicks?: PlanPick[]
}

/** Proposals added or changed since the page loaded, by number. The sample data itself is never edited. */
const records = new Map<string, ProposalRecord>()

/** The numbers of those hidden from the list. */
const hiddenOnes = new Set<string>()
export const setHidden = (proposalNumber: string, hidden: boolean) =>
  void (hidden ? hiddenOnes.add(proposalNumber) : hiddenOnes.delete(proposalNumber))

export function resetProposals() {
  hiddenOnes.clear()
  records.clear()
  resetWork()
}

/** Those the person signed in may see. */
export const currentProposals = (): Proposal[] =>
  [
    ...every.proposals.map((p) => records.get(p.proposalNumber)?.proposal ?? p),
    ...[...records.values()]
      .map((r) => r.proposal)
      .filter((r) => !every.proposals.some((p) => p.proposalNumber === r.proposalNumber)),
  ]
    .filter((p) => isMine(p.accountNumber) && isKept(p))
    .map((p) => (hiddenOnes.has(p.proposalNumber) ? { ...p, hidden: true } : p))

/** An order starts when its proposal is accepted. */
export const currentOrders = (): Order[] =>
  currentProposals().flatMap((p) => {
    if (!p.orderStatus) return []
    const record = records.get(p.proposalNumber)
    const sample = every.orders.find((o) => o.proposalNumber === p.proposalNumber)
    if (!record) return sample ? [sample] : []
    const order = { ...makeOrder(p, record.plans[0]?.name ?? ''), submittedOn: record.submittedOn }
    return [{ ...order, ...officeColumns(order, workOf(order)) }]
  })

export const findOrder = (proposalNumber: unknown) =>
  currentOrders().find((o) => o.proposalNumber === proposalNumber)

/** Whoever's it is. The fake API answers with findProposal, which leaves out other dealerships'. */
export function recordOf(proposalNumber: unknown): ProposalRecord | undefined {
  const sample = every.proposals.find((p) => p.proposalNumber === proposalNumber)
  return records.get(String(proposalNumber)) ?? (sample && fromSample(sample))
}

export function findProposal(proposalNumber: unknown): ProposalRecord | undefined {
  const found = recordOf(proposalNumber)
  return found && isMine(found.proposal.accountNumber) && isKept(found.proposal) ? found : undefined
}

export function keepProposal(record: ProposalRecord) {
  records.set(record.proposal.proposalNumber, record)
  return record
}

const round = (n: number, digits = 2) => Math.round(n * 10 ** digits) / 10 ** digits
const totalsOf = (content: NewProposal) => proposalTotals(formFromProposal(content), catalog)

const nameOf = (list: 'batteries' | 'adders' | 'mainService', id: string) =>
  catalog[list].find((i) => i.id === id)?.name ?? id

/** Costs and warranties, item by item. */
function breakdownOf(content: NewProposal): ProposalBreakdown {
  const form = formFromProposal(content)
  const { baseCost, commission, basePpw, systemPpw, warranties, kw } = proposalTotals(form, catalog)
  const items = (list: 'batteries' | 'adders' | 'mainService') =>
    content[list].flatMap(({ id, qty }) => {
      const item = catalog[list].find((i) => i.id === id)
      return item
        ? [
            {
              id,
              name: item.name,
              detail: item.detail,
              price: item.price,
              qty,
              info: item.info,
              maxBackfeed: item.maxBackfeed,
            },
          ]
        : []
    })
  const warrantiesIn = (group: Warranty['group']) =>
    warranties
      .filter((w) => w.group === group)
      .map(({ id, covers, itemName, extended, years, cost }) => ({
        covers,
        itemId: itemName && id,
        type: warrantyTypeName(group, extended),
        years,
        cost,
      }))
  return {
    arrays: form.arrays.map((row, i) => {
      const { kw, kwh, cost } = arrayTotals(row, form.panelModel, catalog)
      return { ...content.arrays[i], kw, kwh, cost }
    }),
    batteries: items('batteries'),
    adders: items('adders'),
    mainService: items('mainService'),
    powerOutput: powerOutput(inverterSize(content.inverterModel, catalog, kw)),
    baseCost,
    commission,
    basePpw,
    systemPpw,
    fees: catalog.fees,
    rebate: catalog.rebates.find((r) => r.code === content.rebateCode)?.amount ?? 0,
    equipmentWarranty: warrantiesIn('equipment'),
    installerWarranty: warrantiesIn('installer'),
  }
}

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
    breakdown: breakdownOf(content),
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
export function makePlans(
  content: NewProposal,
  choices: PlanChoice[],
  letters: readonly string[] = ['A', 'B', 'C', 'D'],
): ProposalPlan[] {
  const totals = totalsOf(content)
  const systemCost = round(totals.baseCost + totals.commission)
  const allowance = content.allowances.reduce((sum, a) => sum + a.amount, 0)
  const rebate = catalog.rebates.find((r) => r.code === content.rebateCode)?.amount ?? 0
  const specialDiscount = (content.consultantDiscount ?? 0) + (content.dealerDiscount ?? 0)
  return choices
    .map((choice, i) => ({ choice, letter: letters[i] }))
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

const picksOf = ({ plans, removedPlans, planPicks = [] }: ProposalRecord): PlanPick[] => {
  const picks = (some: ProposalPlan[], removed: boolean) =>
    some.map(({ letter, company, name }) => ({ letter, choice: { company, name }, removed }))
  return plans.length ? [...picks(plans, false), ...picks(removedPlans, true)] : planPicks
}

/** Works out the plans again: the same companies and plans as before, removed ones too, or else the defaults. */
export function regenerate(record: ProposalRecord, defaults: PlanChoice[]) {
  const picks = picksOf(record)
  if (!picks.length) return { plans: makePlans(record.content, defaults), removedPlans: [] }
  const make = (removed: boolean) => {
    const some = picks.filter((p) => p.removed === removed)
    return makePlans(
      record.content,
      some.map((p) => p.choice),
      some.map((p) => p.letter),
    )
  }
  return { plans: make(false), removedPlans: make(true) }
}

/** Sample proposals only have what the lists show, so the rest is filled in to match. */
function fromSample(proposal: Proposal): ProposalRecord {
  const defaults = standardSystemSettings.own.residential
  const maker = ['Panasonic', 'REC'].find((m) => proposal.panel?.startsWith(m)) ?? 'Hyundai'
  const blank = startingForm(defaults, catalog, ['costBreakdown', 'payment', 'proposalName'])
  // An accepted system has two roof faces and some extra work, so its page has something in every card.
  const full = proposal.status === 'Accepted' && Boolean(proposal.panelQty)
  const face = (id: number, qty: number, azimuth: string) => ({
    id,
    assembly: `${maker} + Tesla + Racking (sample)`,
    installType: 'Concrete Tile',
    azimuth,
    pitch: '20',
    qty: String(qty),
    orientation: 'Portrait' as const,
  })
  const onSecond = full ? Math.floor((proposal.panelQty ?? 0) / 3) : 0
  const form: ProposalForm = {
    ...blank,
    proposalName: proposal.proposalName,
    kind: proposal.type === 'Solar' ? 'solar' : proposal.type === 'Service' ? 'service' : 'addOn',
    customer: proposal.type === 'Service' ? 'existing' : '',
    panelMaker: maker,
    panelModel: systemChoices.panels[maker][0],
    arrays: proposal.panelQty
      ? [face(1, proposal.panelQty - onSecond, '180'), ...(onSecond ? [face(2, onSecond, '225')] : [])]
      : [],
    adders: full ? { ...blank.adders, a8: '1' } : blank.adders,
    mainService: full ? { m3: '1' } : {},
    batteries: proposal.battery ? { b1: String(proposal.batteryQty ?? 1) } : {},
    lumpSum: '1500',
  }
  const content = proposalFromForm(form, form.inverterModel)
  const { equipment, breakdown } = describe(content)
  // The list's size and names win, so a proposal reads the same everywhere.
  const drawn = breakdown.arrays.reduce((sum, a) => sum + a.kw, 0)
  const scale = drawn && proposal.kwDc ? proposal.kwDc / drawn : 1
  const arrays = breakdown.arrays.map((a) => ({
    ...a,
    kw: a.kw * scale,
    kwh: Math.round(a.kwh * scale),
  }))
  const accepted = proposal.status === 'Accepted'
  const order = every.orders.find((o) => o.proposalNumber === proposal.proposalNumber)
  const all = makePlans(content, defaults.solarPlans)
  const [first, ...others] = all.map((plan) =>
    plan.letter === 'A' && proposal.status === 'Sent' ? { ...plan, status: 'Sent' as const } : plan,
  )
  // The order names the plan. Its figures come from the same company's, or the purchase.
  const named = order?.planName
  const pickedPlan =
    all.find(
      ({ company }) =>
        named?.includes(company === 'Solar Topps' ? 'Purchase' : company.split(' ')[0]) ?? false,
    ) ?? first
  const plans = accepted
    ? [{ ...pickedPlan, name: named ?? first.name, status: 'Accepted' as const }]
    : [first, ...others]
  const everyAnswer = Object.fromEntries(
    checklistGroups(plans[0]).flatMap((g) => g.questions.map((q) => [q.id, q.options[0]])),
  ) as ChecklistAnswers

  return {
    proposal,
    content,
    plans,
    removedPlans: [],
    breakdown: {
      ...breakdown,
      arrays,
      batteries: breakdown.batteries.map((b) => ({ ...b, name: proposal.battery ?? b.name })),
    },
    equipment: equipment.map((e) =>
      e.part === 'Panel'
        ? { ...e, name: proposal.panel! }
        : e.part === 'Battery'
          ? { ...e, name: proposal.battery! }
          : e,
    ),
    productionKwh: arrays.reduce((sum, a) => sum + a.kwh, 0),
    // Those that have gone to the customer are past their credit check.
    credit:
      (accepted || proposal.status === 'Sent') && hasCreditCheck(plans[0])
        ? {
            company: plans[0].company,
            status: 'Approved',
            limit: Math.ceil((plans[0].grossCost * 1.2) / 5000) * 5000,
            expiresOn: new Date(Date.parse(proposal.lastModified) + 90 * 24 * 60 * 60 * 1000).toISOString(),
            updatedOn: proposal.lastModified,
          }
        : null,
    checklist: {
      answers: order?.submittedOn ? { ...everyAnswer, recentPurchase: 'No' } : {},
      notes: '',
    },
    files: order?.submittedOn ? [{ name: 'utility-bill.pdf', addedOn: order.submittedOn }] : [],
    submittedOn: order?.submittedOn ?? null,
  }
}

/**
 * The system as an open proposal's page shows it: worked out from its fields. A sample's own figures follow
 * the lists, which name other equipment.
 */
export function fromFields(record: ProposalRecord): ProposalRecord {
  if (!isOpen(record.proposal)) return record
  const { columns, ...worked } = describe(record.content)
  return { ...record, ...worked, proposal: { ...record.proposal, ...columns } }
}

const types = { solar: 'Solar', addOn: 'Add On', service: 'Service' } as const

/** What the plans are worked out from: everything but the name, the picture and what the customer sees. */
const priced = (content: NewProposal) =>
  JSON.stringify({
    ...content,
    proposalName: '',
    show: [],
    // Only for the breaker check.
    mainServicePanel: null,
    // Pictures. The panels are in the arrays.
    designImage: null,
    designLocation: null,
    // Turned panels cost the same.
    arrays: content.arrays.map((a) => ({ ...a, orientation: undefined })),
    // Picked by size, so it only changes when something else does.
    inverterModel: content.autoInverter ? '' : content.inverterModel,
  })

/** The parts of a proposal that come from the form. Plans that no longer match it go. */
export function withContent(record: ProposalRecord, content: NewProposal): ProposalRecord {
  if (record.plans.length && priced(content) === priced(record.content))
    return {
      ...record,
      content,
      proposal: {
        ...record.proposal,
        proposalName: content.proposalName || record.proposal.proposalName,
        lastModified: new Date().toISOString(),
      },
    }
  const { columns, ...worked } = describe(content)
  return {
    ...record,
    content,
    ...worked,
    plans: [],
    removedPlans: [],
    // Another type has other default plans.
    planPicks: content.kind === record.content.kind ? picksOf(record) : undefined,
    proposal: {
      ...record.proposal,
      ...columns,
      // Without a name it goes by its number.
      proposalName: content.proposalName || record.proposal.proposalNumber,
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
      removedPlans: [],
      equipment: [],
      breakdown: breakdownOf(content),
      productionKwh: 0,
      checklist: { answers: {}, notes: '' },
      credit: null,
      files: [],
      submittedOn: null,
    },
    content,
  )
}
