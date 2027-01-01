import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Order } from '../../api/types'
import { orderPath, pendingOrderPath } from '../../lib/paths'
import { dealershipOf } from '../../mocks/data/dealerships'
import { every } from '../../mocks/data/everyDealer'
import { isFinanced, workOf } from '../../mocks/data/orderWork'
import { findOrder } from '../../mocks/data/proposalStore'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'
import { rememberUser } from '../auth/signedInUser'

const { orders } = every
const withStatus = (status: Order['orderStatus']) => orders.filter((o) => o.orderStatus === status)
const now = (o: Order) => findOrder(o.proposalNumber)!
const lastEvent = (o: Order) => workOf(now(o)).history.at(-1)!.activity
const table = (name: string) => screen.findByRole('table', { name })
const linksIn = async (name: string) => within(await table(name)).queryAllByRole('link')
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const dialog = (name: string | RegExp) => screen.findByRole('dialog', { name })
/** Opens a row's menu and picks something from it. */
async function fromMenu(order: Order, item: string) {
  await userEvent.click(await screen.findByRole('button', { name: `Actions for ${order.proposalNumber}` }))
  await userEvent.click(await screen.findByRole('menuitem', { name: item }))
}
/** Finds each order and checks its row. */
async function check(...picked: Order[]) {
  for (const { proposalNumber, name } of picked) {
    const search = await screen.findByRole('searchbox')
    await userEvent.clear(search)
    await userEvent.type(search, name)
    await userEvent.click(await screen.findByRole('checkbox', { name: new RegExp(proposalNumber) }))
  }
}
const footer = async () => within(await screen.findByRole('group', { name: 'Order actions' }))

beforeEach(() => rememberUser('olive.porter@example.com'))

describe("the office's dashboard", () => {
  it('has a count for each list, and the count matches its list', async () => {
    renderRoute('/dashboard')
    const lists = [
      ['Orders Pending Review', withStatus('Pending Review').length],
      ['Orders Under Review', withStatus('Under Review').length],
      ['Orders Require Attention', withStatus('Attention Required').length],
    ] as const
    for (const [name, count] of lists) {
      const card = await screen.findByRole('button', { name: new RegExp(name) })
      expect(card).toHaveTextContent(String(count))
      await userEvent.click(card)
      expect(await linksIn(name)).toHaveLength(count)
    }
    for (const name of ['Orders Pending Submission', 'Proposals must be manually accepted']) {
      const card = button(new RegExp(name))
      await userEvent.click(card)
      const count = (await linksIn(name)).length
      expect(count).toBeGreaterThan(0)
      expect(card).toHaveTextContent(String(count))
    }
  })

  it('narrows the counts while searching', async () => {
    renderRoute('/dashboard')
    const [order] = withStatus('Pending Review')
    await userEvent.type(
      await screen.findByRole('searchbox', { name: 'Search the dashboard' }),
      order.proposalNumber,
    )
    expect(button(/Orders Pending Review/)).toHaveTextContent('1')
    expect(button(/Orders Under Review/)).toHaveTextContent('0')
    expect(await linksIn('Orders Pending Review')).toHaveLength(1)
  })
})

describe("the office's orders", () => {
  it("lists every dealer's orders, submitted ones first", async () => {
    renderRoute('/orders')
    const pending = withStatus('Pending Submission')
    expect(await screen.findByRole('tab', { name: /^Submitted/ })).toHaveTextContent(
      String(orders.length - pending.length),
    )
    expect(screen.getByRole('tab', { name: /^Pending Submission/ })).toHaveTextContent(String(pending.length))
    expect(new Set(orders.map((o) => dealershipOf(o.accountNumber).id)).size).toBe(3)
    expect(await table('Submitted orders')).toBeInTheDocument()
  })

  it('assigns one order to a processor', async () => {
    const [order] = withStatus('Under Review')
    renderRoute('/dashboard')
    await userEvent.click(await screen.findByRole('button', { name: /Orders Under Review/ }))
    await fromMenu(order, 'Assign To')
    const window = within(await dialog(`Assign Order ${order.proposalNumber}`))
    expect(window.getByRole('button', { name: 'Assign' })).toBeDisabled()
    await userEvent.type(await window.findByRole('searchbox', { name: 'Search User' }), 'carmen')
    expect(window.getAllByRole('radio')).toHaveLength(1)
    await userEvent.click(window.getByRole('radio', { name: 'Carmen Ruiz-Vale' }))
    await userEvent.click(window.getByRole('button', { name: 'Assign' }))
    expect(await screen.findByText('Order assigned to Carmen Ruiz-Vale.')).toBeInTheDocument()
    expect(now(order).processor).toBe('Carmen Ruiz-Vale')
    expect(now(order).orderStatus).toBe('Under Review')
  })

  it('assigns several to me at once, after asking', async () => {
    const picked = withStatus('Pending Review').slice(0, 2)
    renderRoute('/orders')
    await check(...picked)
    await userEvent.click(button('Actions (2)'))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Assign To' }))
    const window = within(await dialog('Assign 2 Orders'))
    await userEvent.click(window.getByRole('button', { name: 'Assign to Me' }))
    await userEvent.click(
      within(await dialog('Confirm Self-Assignment')).getByRole('button', { name: 'Yes, Assign to Me' }),
    )
    expect(await screen.findByText('2 orders assigned to you.')).toBeInTheDocument()
    for (const order of picked) expect(now(order).processor).toBe('Olive Porter')
  })

  it('says to check orders before using the Actions menu', async () => {
    renderRoute('/orders')
    await userEvent.click(await screen.findByRole('button', { name: 'Actions' }))
    expect(await screen.findByText('Check one or more orders first')).toBeInTheDocument()
    for (const name of ['Assign To', 'Cancel Order', 'Place on Hold'])
      expect(screen.getByRole('menuitem', { name })).toHaveAttribute('aria-disabled', 'true')
  })

  it('holds several at once, and takes them off hold again', async () => {
    const picked = withStatus('Under Review').slice(0, 2)
    renderRoute('/orders')
    await check(...picked)
    await userEvent.click(button('Actions (2)'))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Place on Hold' }))
    const window = within(await dialog('Place 2 Orders on Hold'))
    for (const o of picked) expect(window.getByText(new RegExp(o.proposalNumber))).toBeInTheDocument()
    await userEvent.type(window.getByRole('textbox', { name: /^Note/ }), 'Waiting for the HOA')
    await userEvent.click(window.getByRole('checkbox', { name: 'DRM' }))
    await userEvent.click(window.getByRole('button', { name: 'Confirm' }))
    expect(await screen.findByText('2 orders placed on hold.')).toBeInTheDocument()
    for (const order of picked) {
      expect(now(order).orderStatus).toBe('Hold')
      expect(lastEvent(order)).toBe('Order placed on hold (DRM notified)')
    }
    // Their rows are no longer checked.
    await screen.findByRole('button', { name: 'Actions' })

    await check(...picked)
    await userEvent.click(button('Actions (2)'))
    expect(await screen.findByRole('menuitem', { name: 'Cancel Order' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    await userEvent.click(screen.getByRole('menuitem', { name: 'Remove Hold' }))
    await userEvent.click(
      within(await dialog('Take 2 orders off hold?')).getByRole('button', { name: 'Remove Hold' }),
    )
    expect(await screen.findByText('2 orders taken off hold.')).toBeInTheDocument()
    for (const order of picked) expect(now(order).orderStatus).toBe('Under Review')
  })

  it('cancels several at once', async () => {
    const picked = [withStatus('Under Review')[0], withStatus('Pending Review')[0]]
    renderRoute('/orders')
    await check(...picked)
    await userEvent.click(button('Actions (2)'))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Cancel Order' }))
    const window = within(await dialog('Cancel 2 Orders'))
    await userEvent.click(window.getByRole('button', { name: 'Confirm' }))
    expect(await screen.findByText('2 orders canceled.')).toBeInTheDocument()
    for (const order of picked) expect(now(order).orderStatus).toBe('Canceled')
  })

  it('changes none of them when one is not allowed', async () => {
    const [open] = withStatus('Under Review')
    const [approved] = withStatus('Approved')
    renderRoute('/orders')
    await check(open, approved)
    await userEvent.click(button('Actions (2)'))
    expect(await screen.findByText("Approved orders can't go on hold")).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Place on Hold' })).toHaveAttribute('aria-disabled', 'true')
    const body = { proposalNumbers: [open, approved].map((o) => o.proposalNumber), reason: '', notify: [] }
    const sent = await fetch('/api/orders/hold', { method: 'POST', body: JSON.stringify(body) })
    expect(sent.status).toBe(409)
    expect(now(open).orderStatus).toBe('Under Review')
  })
})

describe('an order, for the office', () => {
  it("shows live's facts, tabs and who has it", async () => {
    const [order] = withStatus('Under Review')
    renderRoute(orderPath(order))
    expect(await screen.findByRole('tab', { name: 'Accounting' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Overview',
      'Proposal',
      'Processing Checklist',
      'Accounting',
      'Project Management',
    ])
    expect((await footer()).getAllByText(order.processor!)[0]).toBeInTheDocument()
  })

  it('can be put on hold and taken off again', async () => {
    const [order] = withStatus('Under Review')
    renderRoute(orderPath(order))
    await userEvent.click((await footer()).getByRole('button', { name: 'Hold' }))
    const window = within(await dialog('Place Order on Hold'))
    await userEvent.type(window.getByRole('textbox', { name: /^Note/ }), 'Waiting for the HOA')
    await userEvent.click(window.getByRole('checkbox', { name: 'DRM' }))
    await userEvent.click(window.getByRole('checkbox', { name: 'Dealer' }))
    await userEvent.click(window.getByRole('button', { name: 'Confirm' }))
    expect(await screen.findByText('This order is on hold')).toBeInTheDocument()
    expect(screen.getByText('Waiting for the HOA')).toBeInTheDocument()
    expect(now(order).orderStatus).toBe('Hold')
    expect(lastEvent(order)).toBe('Order placed on hold (DRM and Dealer notified)')
    expect((await footer()).getByRole('button', { name: 'Cancel' })).toBeDisabled()

    await userEvent.click((await footer()).getByRole('button', { name: 'Unhold' }))
    await userEvent.click(within(await dialog(/off hold/)).getByRole('button', { name: 'Remove Hold' }))
    await waitFor(() => expect(now(order).orderStatus).toBe('Under Review'))
  })

  it('goes back to the dealer from any tab, and needs at least one thing to fix', async () => {
    const [order] = withStatus('Under Review')
    renderRoute(orderPath(order))
    await userEvent.click((await footer()).getByRole('button', { name: 'Send Back' }))
    const window = within(await dialog('Send Back to Dealer'))
    await userEvent.click(window.getByRole('button', { name: 'Send Back' }))
    expect(window.getByText('Check at least one thing to fix.')).toBeInTheDocument()
    await userEvent.click(window.getByRole('checkbox', { name: 'Add a copy of the deed' }))
    await userEvent.type(window.getByRole('textbox', { name: /^Note/ }), 'Bought in October')
    await userEvent.click(window.getByRole('button', { name: 'Send Back' }))
    // The note is in the window's field too, until it has closed.
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByText('Bought in October')).toBeInTheDocument()
    expect(now(order)).toMatchObject({
      orderStatus: 'Attention Required',
      fixes: [{ reason: 'deed', note: 'Bought in October', done: null }],
    })
  })

  it('says so when it could not be sent back', async () => {
    server.use(http.post('/api/orders/:number/send-back', () => new HttpResponse(null, { status: 500 })))
    const [order] = withStatus('Under Review')
    renderRoute(orderPath(order))
    await userEvent.click((await footer()).getByRole('button', { name: 'Send Back' }))
    const window = within(await dialog('Send Back to Dealer'))
    await userEvent.click(window.getByRole('checkbox', { name: 'Add a copy of the deed' }))
    await userEvent.click(window.getByRole('button', { name: 'Send Back' }))
    expect(await window.findByText(/Couldn't send the order back/)).toBeInTheDocument()
    expect(now(order).orderStatus).toBe('Under Review')
  })

  it('can be canceled, and is locked after that', async () => {
    const [order] = withStatus('Under Review')
    renderRoute(orderPath(order, 'checklist'))
    await userEvent.click((await footer()).getByRole('button', { name: 'Cancel' }))
    await userEvent.click(within(await dialog('Cancel Order')).getByRole('button', { name: 'Confirm' }))
    expect(await screen.findByText('This order was canceled')).toBeInTheDocument()
    expect(now(order).orderStatus).toBe('Canceled')
    for (const name of ['Assign To', 'Cancel', 'Hold', 'Send Back'])
      expect((await footer()).getByRole('button', { name })).toBeDisabled()
    expect(screen.getAllByRole('radio').every((r) => r.matches(':disabled'))).toBe(true)
  })

  it('says so when it could not be put on hold', async () => {
    server.use(http.post('/api/orders/hold', () => new HttpResponse(null, { status: 500 })))
    const [order] = withStatus('Under Review')
    renderRoute(orderPath(order))
    await userEvent.click((await footer()).getByRole('button', { name: 'Hold' }))
    const window = within(await dialog('Place Order on Hold'))
    await userEvent.click(window.getByRole('button', { name: 'Confirm' }))
    expect(await window.findByText(/Couldn't place the order on hold/)).toBeInTheDocument()
    expect(now(order).orderStatus).toBe('Under Review')
  })
})

describe('the processing checklist, for the office', () => {
  const [order] = withStatus('Under Review')
  const answer = (question: string | RegExp, value: string) =>
    userEvent.click(within(screen.getByRole('group', { name: question })).getByRole('radio', { name: value }))
  const open = async (order: Order) => {
    const view = renderRoute(orderPath(order, 'checklist'))
    await screen.findByRole('form', { name: 'Processing Checklist' })
    return view
  }
  const save = async () => userEvent.click((await footer()).getByRole('button', { name: 'Save' }))

  it('approves an order', async () => {
    await open(order)
    // The lender's questions, which this order has.
    expect(isFinanced(order)).toBe(true)
    await answer(/Financing Portal match at least 1 name/, 'Yes')
    await answer(/Financing Portal match the name on the Parcel/, 'Yes')
    await answer(/Is the status of the Financing Portal Approved/, 'Yes')
    await answer(/has the requirement been met/, 'Yes')
    await answer(/^Has the Utility Packet been signed/, 'Yes')
    await answer(/^Has the Agreement been signed/, 'Yes')
    await answer('Is the site suitable for installation?', 'Yes')
    await answer('Is a change order required?', 'No')
    await answer('Is this order approved?', 'Yes')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await save()
    expect(await screen.findByText('Order approved.')).toBeInTheDocument()
    expect(now(order)).toMatchObject({
      orderStatus: 'Approved',
      documentStatus: 'Approved',
      engineeringStatus: 'Approved',
    })
    await waitFor(() => expect(screen.getAllByRole('radio')[0]).toBeDisabled())
  })

  it('asks before approving with questions open', async () => {
    await open(order)
    await answer('Is this order approved?', 'Yes')
    const window = within(await dialog('Confirm Order Approval'))
    expect(window.getByText(/not answered yet/)).toBeInTheDocument()
    await userEvent.click(window.getByRole('button', { name: 'No' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const approved = within(screen.getByRole('group', { name: 'Is this order approved?' }))
    expect(approved.getByRole('radio', { name: 'Yes' })).not.toBeChecked()
  })

  it('rejects an order that the rep has nothing to do for', async () => {
    await open(order)
    await answer('Is this order approved?', 'No')
    await answer(/require attention from the Account Rep/, 'No')
    await save()
    await waitFor(() => expect(now(order).orderStatus).toBe('Rejected'))
  })

  it('asks what to fix when the rep has to do something, starting with the "No" answers', async () => {
    await open(order)
    await answer(/^Has the Utility Packet been signed/, 'No')
    expect(screen.getByText(/^Dealer to-do: Get the utility packet signed/)).toBeInTheDocument()
    await answer('Is this order approved?', 'No')
    await answer(/require attention from the Account Rep/, 'Yes')
    await save()
    const window = within(await dialog('Send Back to Dealer'))
    expect(window.getByRole('checkbox', { name: /^Get the utility packet signed/ })).toBeChecked()
    expect(window.getAllByRole('checkbox', { checked: true })).toHaveLength(1)
    expect(now(order).orderStatus).toBe('Under Review')
    await userEvent.click(window.getByRole('button', { name: 'Send Back' }))
    expect(await screen.findByText('Order sent back to the dealer.')).toBeInTheDocument()
    expect(now(order)).toMatchObject({ orderStatus: 'Attention Required', documentStatus: 'Rejected' })
    expect(now(order).fixes.map((f) => f.reason)).toEqual(['packet'])
    // Nothing is left to save.
    expect((await footer()).getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('sends it back from the footer, with what was just filled in', async () => {
    await open(order)
    await answer(/^Has the Agreement been signed/, 'No')
    await userEvent.click((await footer()).getByRole('button', { name: 'Send Back' }))
    const window = within(await dialog('Send Back to Dealer'))
    await userEvent.click(window.getByRole('checkbox', { name: 'Something else' }))
    await userEvent.click(window.getByRole('button', { name: 'Send Back 2 Items' }))
    expect(window.getByText('Say what needs fixing')).toBeInTheDocument()
    await userEvent.type(window.getByRole('textbox', { name: /^What needs fixing/ }), 'Call the HOA')
    await userEvent.click(window.getByRole('button', { name: 'Send Back 2 Items' }))
    const card = within(await screen.findByRole('region', { name: /^Sent Back to the Dealer/ }))
    expect(card.getByText('Call the HOA')).toBeInTheDocument()
    expect(card.getAllByText('Not Done')).toHaveLength(2)
    expect(workOf(now(order)).review.answers).toMatchObject({ agreementSigned: 'No', needsRep: 'Yes' })
    expect(lastEvent(order)).toBe('Order sent back to the dealer with 2 things to fix')
  })

  it('stays open until needed notes and follow-ups are there', async () => {
    await open(order)
    await answer(/^Has the Agreement been signed/, 'N/A')
    await answer('Is a change order required?', 'Yes')
    await save()
    expect(await screen.findByText(/Some answers need more/)).toBeInTheDocument()
    expect(screen.getByText('Please add a note')).toBeInTheDocument()
    expect(screen.getByText('Please answer this too')).toBeInTheDocument()
    expect(workOf(now(order)).review).toEqual(workOf(order).review)

    await userEvent.click(button('Clear: Is a change order required?'))
    await answer(/^Has the Agreement been signed/, 'Yes')
    await save()
    expect(await screen.findByText('Processing checklist saved.')).toBeInTheDocument()
    expect(now(order).orderStatus).toBe('Under Review')
  })

  it('asks before leaving with unsaved answers', async () => {
    await open(order)
    await answer('Is a change order required?', 'No')
    await userEvent.click(screen.getByRole('tab', { name: 'Overview' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent(/unsaved/i)
  })
})

it('an order still to submit opens for the office too', async () => {
  const [order] = withStatus('Pending Submission')
  renderRoute(pendingOrderPath(order))
  expect(await screen.findByRole('button', { name: 'Design Complete' })).toBeInTheDocument()
})
