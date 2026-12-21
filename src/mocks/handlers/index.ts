import { dealerHandlers } from './dealer'
import { requestHandlers } from './requests'

/** One handler file per portal area; add each new area's handlers here. */
export const handlers = [...requestHandlers, ...dealerHandlers]
