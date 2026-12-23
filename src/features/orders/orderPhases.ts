/** One thing that has to happen on an order. Its status is at `<id>` in the order's progress, its facts at `<id>.<fact>`. */
export interface OrderTask {
  id: string
  title: string
  facts: [id: string, label: string][]
}

export interface OrderPhase {
  title: string
  tasks: OrderTask[]
}

const visit = (done: string): OrderTask['facts'] => [
  ['scheduled', 'Scheduled'],
  ['rescheduled', 'Rescheduled'],
  ['done', done],
]
const approval: OrderTask['facts'] = [
  ['submitted', 'Submitted'],
  ['resubmitted', 'Resubmitted'],
  ['done', 'Approved'],
]

/** The live portal's four phases and their tasks, in its order. */
export const orderPhases: OrderPhase[] = [
  {
    title: 'Verification',
    tasks: [
      {
        id: 'salesOrder',
        title: 'Sales Order',
        facts: [
          ['submitted', 'Order Submitted'],
          ['welcomeEmail', 'Welcome Email Sent'],
          ['welcomeCall', 'Welcome Call'],
          ['done', 'Approved'],
        ],
      },
      { id: 'survey', title: 'Site Survey', facts: visit('Approved') },
      {
        id: 'loan',
        title: 'Loan App',
        facts: [
          ['lender', 'Financial Institution'],
          ['approved', 'Loan Approved'],
          ['expires', 'Loan Expires'],
          ['signed', 'Signed by Customer'],
          ['done', 'NTP Granted'],
        ],
      },
      {
        id: 'agreement',
        title: 'Agreement',
        facts: [
          ['expires', 'Expires'],
          ['signed', 'Customer Signature'],
          ['done', 'Executed'],
        ],
      },
    ],
  },
  {
    title: 'Approvals',
    tasks: [
      {
        id: 'design',
        title: 'Design',
        facts: [
          ['ordered', 'Ordered'],
          ['done', 'Approved'],
        ],
      },
      {
        id: 'permit',
        title: 'Permit',
        facts: [
          ['required', 'Permit Required?'],
          ...approval,
          ['electricalType', 'Electrical Permit Type'],
          ['electricalSubmitted', 'Electrical Permit Submitted'],
          ['electricalApproved', 'Electrical Permit Approved'],
          ['fireRequired', 'Fire Permit Required?'],
          ['fireSubmitted', 'Fire Permit Submitted'],
          ['fireApproved', 'Fire Permit Approved'],
        ],
      },
      {
        id: 'hoa',
        title: 'HOA',
        facts: [
          ['form', 'Form Received'],
          ['submitted', 'Submitted'],
          ['done', 'Approved'],
        ],
      },
      { id: 'reservation', title: 'Reservation', facts: approval },
      { id: 'interconnection', title: 'Interconnection', facts: approval },
    ],
  },
  {
    title: 'Installation',
    tasks: [
      // The live portal gives only a status for the installation itself.
      { id: 'install', title: 'Install', facts: [] },
      { id: 'electrical', title: 'Electrical', facts: visit('Complete') },
      { id: 'battery', title: 'Battery', facts: visit('Complete') },
      { id: 'panelUpgrade', title: 'Panel Upgrade', facts: visit('Inspection Approved') },
      { id: 'derate', title: 'Derate', facts: visit('Inspection Approved') },
      { id: 'msa', title: 'MSA', facts: visit('Complete') },
      {
        id: 'roof',
        title: 'Roof',
        facts: [
          ['allowance', 'Allowance'],
          ['redone', 'Redone'],
          ['roughScheduled', 'Rough Scheduled'],
          ['roughRescheduled', 'Rough Rescheduled'],
          ['roughDone', 'Rough Complete'],
          ['scheduled', 'Final Scheduled'],
          ['rescheduled', 'Final Rescheduled'],
          ['done', 'Final Complete'],
        ],
      },
    ],
  },
  {
    title: 'Completion',
    tasks: [
      { id: 'inspection', title: 'City Inspection', facts: visit('Approved') },
      {
        id: 'utilityDocs',
        title: 'Utility Docs',
        facts: [
          ['certificate', 'Completion Certificate Uploaded'],
          ['meter', 'Meter Set Ready'],
          ['done', 'PTO Granted'],
        ],
      },
      {
        id: 'commissioning',
        title: 'Commissioning',
        facts: [
          ['scheduled', 'Scheduled'],
          ['done', 'Complete'],
        ],
      },
      {
        id: 'monitoring',
        title: 'Monitoring',
        facts: [
          ['created', 'Profile Created'],
          ['done', 'Activated'],
        ],
      },
      { id: 'birdScreen', title: 'Bird Screen', facts: visit('Complete') },
    ],
  },
]

export type OrderProgress = Partial<Record<string, string>>
export const notNeeded = 'Not Needed'
export const statusOf = (progress: OrderProgress, { id }: OrderTask) => progress[id] ?? '--'

/** How many of a phase's tasks are finished, of the ones this order needs. */
export function phaseCount({ tasks }: OrderPhase, progress: OrderProgress) {
  const needed = tasks.filter((t) => statusOf(progress, t) !== notNeeded)
  return { done: needed.filter((t) => statusOf(progress, t) === 'Completed').length, needed: needed.length }
}

export interface Milestone {
  id: 'M1' | 'M2'
  /** What has to happen before this half of the commission is paid. */
  dates: [fact: string, label: string][]
}

export const milestones: Milestone[] = [
  {
    id: 'M1',
    dates: [
      ['salesOrder.done', 'Sales Order Approved'],
      ['survey.done', 'Site Survey Approved'],
      ['agreement.done', 'Agreement Execution'],
      ['loan.done', 'NTP Granted'],
    ],
  },
  {
    id: 'M2',
    dates: [
      ['reservation.done', 'Reservation Approved'],
      ['permit.done', 'Permit Approved'],
      ['roof.done', 'Roof Completion'],
      ['install.done', 'Install Completion'],
    ],
  },
]
