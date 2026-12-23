import type { OrderOffice } from '../features/orders/useOrderOffice'
import type { ProposalOffice } from '../features/proposals/useProposalOffice'

const nothing = () => {}

/** For stories: the office's actions, without what they open. */
export const officeStub: OrderOffice = {
  assign: nothing,
  cancel: nothing,
  hold: nothing,
  unhold: nothing,
  proposalHistory: nothing,
}
export const proposalOfficeStub: ProposalOffice = {
  sendDocument: nothing,
  submitOrder: nothing,
  accept: nothing,
  cancel: nothing,
}
