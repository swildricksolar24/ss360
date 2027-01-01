import type { Proposal, ProposalPlan, SavedProposal } from '../../api/types'
import { formatDate } from '../../lib/format'
import { officeStops } from '../orders/officeStops'
import { hasSystem } from './newProposal'

/** Can still be edited, sent and accepted. */
export const isOpen = ({ status }: Proposal) => status !== 'Accepted' && status !== 'Canceled'

/** The order is with the dealer. It can be submitted at any time: what is missing can follow after it's in. */
export const orderWithDealer = ({ orderStatus }: Proposal) =>
  orderStatus === 'Pending Submission' || orderStatus === 'Attention Required'

/** The office wants something fixed first (see orders/OrderFixes). */
export const isSentBack = ({ orderStatus }: Proposal) => orderStatus === 'Attention Required'

/** Solar needs panels. The other types can be a battery or another item alone. */
export const canGeneratePlans = ({
  proposal,
  content,
  equipment,
}: Pick<SavedProposal, 'proposal' | 'content' | 'equipment'>) =>
  isOpen(proposal) &&
  (content.kind === 'solar' ? equipment.some((e) => e.part === 'Panel') : equipment.length > 0)

/** "Credit Human 10-year" already says whose it is. */
export const planTitle = ({ company, name }: Pick<ProposalPlan, 'company' | 'name'>) =>
  name.startsWith(company) ? name : `${company} ${name}`

/** What a shared proposal's link opens (CustomerProposalPage). */
export const customerLink = (proposalNumber: string, letter: string) =>
  `${window.location.origin}/proposal/${proposalNumber}/${letter}`

export const planLetters = ['A', 'B', 'C', 'D']

/** The one that has to be there first: plans are added back in order, as on live. */
export const planBefore = (letter: string) => planLetters[planLetters.indexOf(letter) - 1]
export const canAddPlan = (letter: string, plans: ProposalPlan[]) =>
  letter === 'A' || plans.some((p) => p.letter === planBefore(letter))

/** Plan A stays: it's the one with credit checks. So does one the customer already has. */
export const canRemovePlan = ({ letter, status }: ProposalPlan) => letter !== 'A' && status === 'Not Sent'

/** Only Plan A includes one, and only where there is a loan to check it for. */
export const hasCreditCheck = ({ letter, apr }: ProposalPlan) => letter === 'A' && apr !== null

/** What the portal can tell is missing for approval. */
export const stillNeeded = ({ proposal, files }: Pick<SavedProposal, 'proposal' | 'files'>) => [
  ...(files.some((f) => f.type === 'Utility') ? [] : ['utility bill']),
  ...(proposal.utilityPacket === 'Signed' ? [] : ['signed utility packet']),
  ...(proposal.agreement === 'Signed' ? [] : ['signed installation agreement']),
]

export const documentNames = { agreement: 'Installation Agreement', utilityPacket: 'Utility Packet' } as const

export interface ProposalStep {
  /** need = waiting on the dealer, wait = with someone else, done = finished. */
  tone: 'need' | 'wait' | 'done'
  kind: string
  title: string
  text: string
  action?: 'edit' | 'generate' | 'plans' | 'submit'
}

/** The one thing to do about this proposal right now, for the top of its page. */
export function proposalStep(saved: SavedProposal): ProposalStep {
  const { proposal, content, submittedOn } = saved
  if (proposal.status === 'Canceled')
    return {
      tone: 'done',
      kind: 'Canceled',
      title: 'This proposal was canceled',
      text: "It stays here for your records and can't be changed.",
    }
  if (proposal.status === 'Draft')
    return canGeneratePlans(saved)
      ? {
          tone: 'need',
          kind: 'Next step',
          title: 'Generate the plans',
          text: 'Plans compare the ways to pay for this system. The customer picks one.',
          action: 'generate',
        }
      : {
          tone: 'need',
          kind: 'Next step',
          title: 'Add equipment',
          text:
            content.kind === 'solar'
              ? 'Plans can be generated once the proposal has panels.'
              : `Plans can be generated once the proposal has ${hasSystem(content.kind) ? 'panels, ' : ''}a battery or another item.`,
          action: 'edit',
        }
  if (proposal.status === 'Created')
    return {
      tone: 'need',
      kind: 'Next step',
      title: 'Share a plan with the customer',
      text: 'Compare the plans, then share one or accept it for the customer.',
      action: 'plans',
    }
  if (proposal.status === 'Sent')
    return {
      tone: 'wait',
      kind: 'With the customer',
      title: 'Waiting for the customer to accept',
      text: 'You can also accept a plan by hand.',
      action: 'plans',
    }

  if (proposal.orderStatus === 'Approved')
    return {
      tone: 'done',
      kind: 'Approved',
      title: 'The order is approved',
      text: 'Installation comes next.',
    }
  const stop = proposal.orderStatus && officeStops[proposal.orderStatus]
  if (stop) return { tone: stop.tone, kind: proposal.orderStatus!, title: stop.title, text: stop.text }
  if (proposal.orderStatus === 'Pending Review' || proposal.orderStatus === 'Under Review')
    return {
      tone: 'wait',
      kind: 'With the office',
      title: 'Nothing for you right now',
      text: `The order was submitted ${formatDate(submittedOn)} and is being reviewed.`,
    }
  if (proposal.orderStatus === 'Attention Required')
    return {
      tone: 'need',
      kind: 'Needs you',
      title: 'The order needs changes',
      text: 'Fix what was flagged, then submit the order again.',
      action: 'submit',
    }
  return {
    tone: 'need',
    kind: 'Ready',
    title: 'Submit the order',
    text: 'You can submit at any time. Documents, files and notes can follow.',
    action: 'submit',
  }
}
