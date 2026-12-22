import { authHandlers } from './auth'
import { dealerHandlers } from './dealer'
import { proposalHandlers } from './proposals'
import { requestHandlers } from './requests'
import { settingsHandlers } from './settings'

/** One handler file per portal area; add each new area's handlers here. */
export const handlers = [
  ...authHandlers,
  ...requestHandlers,
  ...dealerHandlers,
  ...proposalHandlers,
  ...settingsHandlers,
]
