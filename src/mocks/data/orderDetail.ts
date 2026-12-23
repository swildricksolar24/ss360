import type { Order, OrderDetail, OrderEquipment, OrderReview } from '../../api/types'
import { notNeeded, orderPhases, phaseCount, type OrderProgress } from '../../features/orders/orderPhases'
import { sales, salesReport, today } from './dealer'
import { proposalCatalog } from './proposalCatalog'
import type { ProposalRecord } from './proposalStore'

const day = 86_400_000

/**
 * The day after submitting that each step happens, made up. Steps up to day 14 come before the first
 * half of the commission is paid (M1), and steps up to day 60 before the second (M2).
 */
const schedule: Record<string, Record<string, number>> = {
  salesOrder: { submitted: 0, welcomeEmail: 1, welcomeCall: 2, done: 7 },
  survey: { scheduled: 4, done: 10 },
  loan: { approved: 3, signed: 5, done: 13 },
  agreement: { done: 8 },
  design: { ordered: 9, done: 13 },
  permit: { submitted: 18, electricalSubmitted: 18, electricalApproved: 36, done: 38 },
  hoa: { form: 15, submitted: 17, done: 30 },
  reservation: { submitted: 16, done: 35 },
  interconnection: { submitted: 36, done: 50 },
  install: { scheduled: 54, done: 56 },
  electrical: { scheduled: 57, done: 58 },
  battery: { scheduled: 58, done: 59 },
  panelUpgrade: { scheduled: 47, done: 49 },
  derate: { scheduled: 47, done: 49 },
  msa: { scheduled: 48, done: 50 },
  roof: { roughScheduled: 44, roughDone: 45, scheduled: 51, done: 52 },
  inspection: { scheduled: 64, done: 65 },
  utilityDocs: { certificate: 66, meter: 72, done: 80 },
  commissioning: { scheduled: 82, done: 83 },
  monitoring: { created: 57, done: 83 },
  birdScreen: { scheduled: 70, done: 71 },
}
/** An order the office hasn't approved gets no further than this. */
const beforeApproval = 5
/** A visit is on the calendar this many days ahead. */
const bookedAhead = 7

/** Which tasks an order skips. Sample orders differ by the digits in their number. */
function skipped(order: Order, { proposal, equipment }: ProposalRecord) {
  const digits = [...order.proposalNumber].reduce((sum, c) => sum + (Number(c) || 0), 0)
  const upgrade = equipment.some((e) => e.part === 'Main Service') || digits % 4 === 0
  return new Set([
    ...(order.planName.startsWith('Purchase') ? ['loan'] : []),
    ...(proposal.battery ? [] : ['battery']),
    ...(upgrade ? ['derate'] : ['panelUpgrade', ...(digits % 4 === 1 ? [] : ['derate'])]),
    ...(digits % 3 === 0 ? [] : ['hoa']),
    ...(digits % 5 === 0 ? [] : ['msa']),
    ...(digits % 2 === 0 ? [] : ['birdScreen']),
  ])
}

function progressOf(order: Order, record: ProposalRecord, paid: (number | undefined)[]): OrderProgress {
  const start = new Date(order.submittedOn!).getTime()
  // An order submitted in the prototype just now is later than the sample data's "today".
  const now = Math.max(today.getTime(), start)
  const [m1, m2] = paid
  // Sample payments already have dates, so what they are paid for is fitted in before them.
  const at = (n: number) => {
    if (m1 === undefined) return start + n * day
    if (n <= 14) return start + (m1 - start) * (n / 14)
    if (m2 === undefined) return m1 + (n - 14) * day
    return n <= 60 ? m1 + (m2 - m1) * ((n - 14) / 46) : m2 + (n - 60) * day
  }
  const approved = order.orderStatus === 'Approved'
  const reached = (n: number) => (approved || n <= beforeApproval) && at(n) <= now
  const date = (time: number) => new Date(time).toISOString()

  const skip = skipped(order, record)
  const progress: OrderProgress = {}
  for (const [task, steps] of Object.entries(schedule)) {
    if (skip.has(task)) {
      progress[task] = notNeeded
      continue
    }
    for (const [step, n] of Object.entries(steps)) {
      const booked = /scheduled$/i.test(step)
      if (booked ? reached(Math.max(0, n - bookedAhead)) : reached(n))
        progress[`${task}.${step}`] = date(at(n))
    }
    const known = Object.keys(steps).filter((step) => progress[`${task}.${step}`])
    progress[task] = known.includes('done')
      ? 'Completed'
      : known.length === 0
        ? 'Not Started'
        : known.every((step) => /scheduled$/i.test(step))
          ? 'Scheduled'
          : 'In Progress'
  }

  // What isn't a step of its own.
  if (order.agreement === 'Signed') {
    progress['agreement.signed'] = order.acceptedOn
    if (progress.agreement === 'Not Started') progress.agreement = 'In Progress'
  }
  progress['agreement.expires'] = date(new Date(order.acceptedOn).getTime() + 90 * day)
  if (!skip.has('loan')) {
    progress['loan.lender'] = record.plans[0]?.company
    if (progress['loan.approved'])
      progress['loan.expires'] = date(new Date(progress['loan.approved']).getTime() + 180 * day)
  }
  progress['permit.required'] = 'Yes'
  progress['permit.fireRequired'] = 'No'
  if (progress['permit.submitted']) progress['permit.electricalType'] = 'Solar'
  const allowance = record.content.allowances.find((a) => /roof/i.test(a.type))
  if (allowance) progress['roof.allowance'] = `$${allowance.amount.toLocaleString('en-US')}`
  return progress
}

const makers = ['Hyundai', 'Panasonic', 'REC', 'Tesla', 'Enphase']

/** The proposal's equipment, with a made-up model number for what has a maker. */
function equipmentOf({ equipment }: ProposalRecord): OrderEquipment[] {
  return equipment.map(({ part, name, qty }) => {
    const known = proposalCatalog.batteries.find((b) => b.name === name)?.detail
    const maker =
      known ?? makers.find((m) => name.startsWith(m)) ?? (name.startsWith('Powerwall') ? 'Tesla' : null)
    const size = name.match(/\d[\d.]*/)?.[0].replace('.', '')
    return {
      qty,
      description: name,
      type: part === 'Panel' ? 'Module' : part,
      model: maker && `SAMPLE-${maker.slice(0, 2).toUpperCase()}${size ?? '100'}`,
      maker,
      hasSpecification: maker !== null,
      hasWarranty: maker !== null && part !== 'Inverter',
    }
  })
}

/** How far the office is with checking the order, made up to fit its status. */
function reviewOf(order: Order, financed: boolean): OrderReview {
  const loan = financed ? 'Yes' : 'N/A'
  const signed = (document: 'agreement' | 'utilityPacket') => (order[document] === 'Signed' ? 'Yes' : 'No')
  const validation = {
    billProvided: 'Yes',
    parcelName: 'Yes',
    financeNameAgreement: loan,
    financeNameParcel: loan,
    financeApproved: loan,
  } as const
  const documents = {
    packetSigned: signed('utilityPacket'),
    agreementSigned: signed('agreement'),
    requirementMet: 'N/A',
  } as const
  if (order.orderStatus === 'Approved')
    return {
      answers: { ...validation, ...documents, siteSuitable: 'Yes', changeOrder: 'No', orderApproved: 'Yes' },
      notes: {},
    }
  if (order.orderStatus === 'Requires Attention')
    return {
      answers: { ...validation, ...documents, billProvided: 'No' },
      notes: { utilityBill: 'The last page of the bill is missing. Please add the whole bill.' },
    }
  return { answers: { billProvided: 'Yes', parcelName: 'Yes' }, notes: {} }
}

/** An order's own page. Everything the lists don't have is made up to match them. */
export function orderDetail(order: Order, record: ProposalRecord): OrderDetail {
  const { proposalNumber, siteNumber } = order
  const commission = sales.summary.find((c) => c.proposalNumber === proposalNumber)
  const project = salesReport.projects.find((p) => p.proposalNumber === proposalNumber)
  const payments = sales.entries.filter((e) => e.proposalNumber === proposalNumber && e.amount < 0)
  const progress = progressOf(
    order,
    record,
    payments.map((p) => new Date(p.postedOn).getTime()),
  )
  const financeCost = project && progress.loan !== notNeeded ? Math.round(project.grossSale * 0.05) : 0
  const current = orderPhases.find((phase) => {
    const { done, needed } = phaseCount(phase, progress)
    return done < needed
  })
  return {
    order,
    equipment: equipmentOf(record),
    review: reviewOf(order, progress.loan !== notNeeded),
    projectNumber: siteNumber,
    agreementNumber: commission?.agreementNumber ?? null,
    stage: current?.title ?? 'Completed',
    progress,
    commission:
      commission && project
        ? {
            // What is left of the price, so the breakdown adds up to it.
            systemCost: project.grossSale - project.cos - project.markup - financeCost + project.discount,
            markup: project.markup,
            cos: project.cos,
            discount: project.discount,
            financeCost,
            salesPrice: project.grossSale,
            backCharged: project.backCharge,
            net: commission.netCommission,
            paid: commission.paid,
            pending: commission.pending,
            payments: [
              ...payments.map((p, i) => ({
                id: p.id,
                type: 'Payment' as const,
                milestone: i === 0 ? ('M1' as const) : ('M2' as const),
                amount: -p.amount,
                category: 'Commission',
                paidOn: p.postedOn,
                method: 'Direct deposit',
                notes: '',
              })),
              ...(project.backCharge
                ? [
                    {
                      id: 'back-charge',
                      type: 'Back Charge' as const,
                      milestone: 'M1' as const,
                      amount: -project.backCharge,
                      category: 'Permit fee',
                      paidOn: payments[0]?.postedOn ?? order.submittedOn!,
                      method: 'Deduction',
                      notes: 'Permit was resubmitted.',
                    },
                  ]
                : []),
            ],
          }
        : null,
  }
}
