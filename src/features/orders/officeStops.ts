import type { OrderStatus } from '../../api/types'

/** What the dealer reads about an order the office has stopped. */
export const officeStops: Partial<
  Record<OrderStatus, { tone: 'wait' | 'done'; short: string; title: string; text: string }>
> = {
  Hold: {
    tone: 'wait',
    short: 'On hold',
    title: 'The order is on hold',
    text: "The office put it on hold. It can't be changed until the hold is removed.",
  },
  Rejected: {
    tone: 'done',
    short: 'Rejected',
    title: 'The order was rejected',
    text: 'The office rejected it. Ask them in the chat if you have questions.',
  },
  Canceled: {
    tone: 'done',
    short: 'Canceled',
    title: 'The order was canceled',
    text: "It stays here for your records and can't be changed.",
  },
}
