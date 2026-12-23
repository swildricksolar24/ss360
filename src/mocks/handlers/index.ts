import { authHandlers } from './auth'
import { chatHandlers } from './chat'
import { dealerHandlers } from './dealer'
import { orderHandlers } from './orders'
import { proposalHandlers } from './proposals'
import { requestHandlers } from './requests'
import { settingsHandlers } from './settings'
import { supportHandlers } from './support'

/** One handler file per portal area; add each new area's handlers here. */
export const handlers = [
  ...authHandlers,
  ...requestHandlers,
  ...dealerHandlers,
  ...orderHandlers,
  ...proposalHandlers,
  ...settingsHandlers,
  ...supportHandlers,
  ...chatHandlers,
]
