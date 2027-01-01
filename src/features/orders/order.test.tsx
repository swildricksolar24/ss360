import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { Order, OrderDetail } from '../../api/types'
import { formatCurrency } from '../../lib/format'
import { accountPath, orderPath, pendingOrderPath, proposalPath } from '../../lib/paths'
import { accounts, orders, proposals, sales, today } from '../../mocks/data/dealer'
import { orderDetail } from '../../mocks/data/orderDetail'
import { workOf } from '../../mocks/data/orderWork'
import { findOrder, findProposal } from '../../mocks/data/proposalStore'
import { server } from '../../mocks/node'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { countsAsPaid } from './countsAsPaid'
import { milestones, orderPhases } from './orderPhases'

const sample = (status: Order['orderStatus']) => orders.find((o) => o.orderStatus === status)!
const approved = sample('Approved')
const submitted = sample('Under Review')
const flagged = sample('Attention Required')
const pending = sample('Pending Submission')
const detailOf = (o: Order) => orderDetail(o, findProposal(o.proposalNumber)!)
const heading = (o: Order) => screen.findByRole('heading', { level: 2, name: `Order ${o.proposalNumber}` })
const nameOf = (o: Order) => accounts.find((a) => a.accountNumber === o.accountNumber)!.name
const tab = (name: string) => screen.getByRole('tab', { name })

describe('Order page', () => {
  it('opens inside its account, whose menu and card stay', async () => {
    renderRoute(orderPath(approved, 'commission'))
    await heading(approved)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(nameOf(approved))
    expect(accountLink('Orders')).toHaveAttribute('aria-current', 'page')
    expect(accountLink('Address')).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Commission',
      'Overview',
      'Processing Checklist',
      'Project Management',
    ])
    const crumbs = within(screen.getByRole('navigation', { name: 'Breadcrumb' }))
    expect(crumbs.getByText(`Order ${approved.proposalNumber}`)).toHaveAttribute('aria-current', 'page')
    // The account goes by its name, and going back to it stays on the order's site.
    const owner = accounts.find((a) => a.accountNumber === approved.accountNumber)!
    expect(crumbs.getByRole('link', { name: owner.name })).toHaveAttribute(
      'href',
      accountPath(approved.accountNumber, 'details', approved.siteNumber),
    )
  })

  it('opens on the overview, with what was sold and its papers', async () => {
    const { router } = renderRoute(`/accounts/${approved.accountNumber}/orders/${approved.proposalNumber}`)
    await heading(approved)
    expect(router.state.location.pathname).toBe(orderPath(approved))
    expect(tab('Overview')).toHaveAttribute('aria-selected', 'true')
    for (const name of [
      'Order Status',
      'Proposal',
      'Document Status',
      'Addendum(s)',
      'Order Docs',
      'Equipment',
    ])
      expect(screen.getByRole('region', { name })).toBeInTheDocument()
    const equipment = within(screen.getByRole('table', { name: 'Equipment' }))
    expect(equipment.getAllByRole('row')).toHaveLength(detailOf(approved).equipment.length + 1)
    expect(screen.getByRole('link', { name: 'View Proposal' })).toHaveAttribute(
      'href',
      proposalPath(approved),
    )
    expect(screen.queryByRole('region', { name: 'Next step' })).not.toBeInTheDocument()
  })

  it('keeps the tab in the address, so Back works', async () => {
    const { router } = renderRoute(orderPath(submitted))
    await heading(submitted)
    await userEvent.click(tab('Commission'))
    expect(router.state.location.pathname).toBe(orderPath(submitted, 'commission'))
    await router.navigate(-1)
    await waitFor(() => expect(tab('Overview')).toHaveAttribute('aria-selected', 'true'))
  })

  it('shows what the office has checked, to read only', async () => {
    renderRoute(orderPath(submitted, 'checklist'))
    await heading(submitted)
    const part = (name: string) => within(screen.getByRole('region', { name }))
    expect(part('Order Validation 2 of 5 answered').getAllByText('Yes')).toHaveLength(4)
    for (const name of ['Document Approval 0 of 3', 'Engineering 0 of 2', 'Order Approval 0 of 1'])
      expect(screen.getByRole('region', { name: `${name} answered` })).toBeInTheDocument()
    const main = within(screen.getByRole('main'))
    expect(main.queryByRole('radio')).not.toBeInTheDocument()
    expect(main.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('says what the office wants changed', async () => {
    renderRoute(orderPath(flagged, 'checklist'))
    await heading(flagged)
    // At the top as something to fix, and beside the question it's about.
    expect(screen.getAllByText(/The last page of the bill is missing/)).toHaveLength(2)
  })

  it('shows the four phases, and opens a task to its dates', async () => {
    renderRoute(orderPath(approved, 'project'))
    await heading(approved)
    for (const { title } of orderPhases)
      expect(screen.getByRole('region', { name: title })).toBeInTheDocument()
    // A timeline of the four phases above them, with the one under way marked.
    const steps = within(screen.getByRole('list', { name: 'Order progress' })).getAllByRole('listitem')
    expect(steps.map((s) => s.textContent)).toEqual(
      orderPhases.map((p) => expect.stringContaining(p.title) as unknown as string),
    )
    expect(steps.filter((s) => s.getAttribute('aria-current') === 'step').length).toBeLessThanOrEqual(1)
    const task = screen.getByRole('button', { name: /^Sales Order/ })
    expect(task).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(task)
    expect(await screen.findByText('Welcome Email Sent')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show All Dates' }))
    for (const button of screen.getAllByRole('button', { name: /Completed$/ }))
      expect(button).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Hide All Dates' }))
    expect(task).toHaveAttribute('aria-expanded', 'false')
  })

  it('says whether Refresh worked', async () => {
    renderRoute(orderPath(approved, 'project'))
    await heading(approved)
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(await screen.findByText('The order is up to date.')).toBeInTheDocument()
    server.use(http.get('/api/orders/:proposalNumber', () => new HttpResponse(null, { status: 500 })))
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    // The app tries twice, a second apart, before it gives up.
    expect(await screen.findByText(/^Couldn't refresh the order/, {}, { timeout: 3000 })).toBeInTheDocument()
    // What was there stays.
    expect(screen.getByRole('region', { name: 'Verification' })).toBeInTheDocument()
  })

  it('shows the commission and its payments', async () => {
    renderRoute(orderPath(approved, 'commission'))
    await heading(approved)
    const commission = sales.summary.find((c) => c.proposalNumber === approved.proposalNumber)!
    expect(screen.getAllByText(formatCurrency(commission.netCommission)).length).toBeGreaterThan(0)
    const table = within(screen.getByRole('table', { name: 'Account Summary' }))
    expect(table.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Payment Type',
      'Amount',
      'Applied to',
      'Category',
      'Date',
      'Payment method',
      'Notes',
    ])
    expect(table.getAllByRole('row')).toHaveLength(detailOf(approved).commission!.payments.length + 1)
  })

  it('says so when there is no commission yet', async () => {
    const detail: OrderDetail = { ...detailOf(submitted), commission: null }
    server.use(http.get('/api/orders/:proposalNumber', () => HttpResponse.json(detail)))
    renderRoute(orderPath(submitted, 'commission'))
    expect(await screen.findByRole('heading', { name: 'No commission yet' })).toBeInTheDocument()
  })

  it('says what to fix when it was sent back, and goes in again from here', async () => {
    renderRoute(orderPath(flagged))
    await heading(flagged)
    const card = () => within(screen.getByRole('region', { name: /^Fix and Submit Again/ }))
    const [bill, packet] = flagged.fixes
    expect(flagged.fixes.map((f) => f.reason)).toEqual(['billAddress', 'packet'])
    expect(card().getByText(bill.note)).toBeInTheDocument()
    expect(card().getByText('0 of 2 done')).toBeInTheDocument()

    // Its own button does it and checks it off.
    await userEvent.click(card().getByRole('button', { name: /^Send Utility Packet/ }))
    const send = within(await screen.findByRole('dialog', { name: 'Send the Utility Packet?' }))
    await userEvent.click(send.getByRole('button', { name: 'Send' }))
    expect(await card().findByText('1 of 2 done')).toBeInTheDocument()
    expect(card().getByRole('checkbox', { name: /^Done: Get the utility packet/ })).toBeChecked()

    await userEvent.click(card().getByRole('button', { name: /^Add Utility Bill/ }))
    const add = await screen.findByRole('dialog', { name: 'Add Utility Bill' })
    await userEvent.upload(
      add.querySelector<HTMLInputElement>('input[type=file]')!,
      new File(['x'], 'whole-bill.pdf', { type: 'application/pdf' }),
    )
    await userEvent.click(within(add).getByRole('button', { name: 'Add File' }))
    expect(await card().findByText('2 of 2 done')).toBeInTheDocument()

    // It can be opened again, and that doesn't keep the order from going in.
    await userEvent.click(card().getByRole('checkbox', { name: /^Done: Get the utility packet/ }))
    expect(await card().findByText('1 of 2 done')).toBeInTheDocument()
    await userEvent.click(card().getByRole('button', { name: 'Submit Again' }))
    const again = within(await screen.findByRole('dialog', { name: 'Submit the order again?' }))
    expect(again.getByText(/Get the utility packet signed/)).toBeInTheDocument()
    expect(again.queryByText(/matches the site address/)).not.toBeInTheDocument()
    await userEvent.click(again.getByRole('button', { name: 'Submit Again' }))
    expect(await screen.findByText('Order submitted.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /^Fix and Submit Again/ })).not.toBeInTheDocument()

    const order = findOrder(flagged.proposalNumber)!
    expect(order.orderStatus).toBe('Under Review')
    expect(order.fixes.map((f) => f.done !== null)).toEqual([true, false])
    expect(packet.done).toBeNull()
    // The office checks the new bill again.
    const { answers } = workOf(order).review
    expect(answers).toMatchObject({ packetSigned: 'No', agreementSigned: 'Yes' })
    expect(answers).not.toHaveProperty('billAddress')
    expect(answers).not.toHaveProperty('orderApproved')
  }, 20_000)

  it('stays as it was, and says so, when checking something off fails', async () => {
    server.use(http.post('/api/proposals/:number/fixed', () => new HttpResponse(null, { status: 500 })))
    renderRoute(orderPath(flagged))
    await heading(flagged)
    const [box] = screen.getAllByRole('checkbox', { name: /^Done:/ })
    await userEvent.click(box)
    expect(await screen.findByText(/Couldn't save that/)).toBeInTheDocument()
    expect(box).not.toBeChecked()
  })

  it('goes to the proposal when no plan is accepted, so there is no order', async () => {
    const open = proposals.find((p) => p.orderStatus === null)!
    const { router } = renderRoute(orderPath(open))
    await waitFor(() => expect(router.state.location.pathname).toBe(proposalPath(open)))
  })
})

describe("The account's Orders", () => {
  it('shows even just one in the table, and Back leaves the order', async () => {
    const { router } = renderRoute(accountPath(approved.accountNumber, 'notes'))
    await screen.findByRole('table', { name: 'Notes' })
    await userEvent.click(accountLink('Orders'))
    const list = within(screen.getByRole('table', { name: 'Orders' }))
    await userEvent.click(list.getByRole('link', { name: approved.proposalNumber }))
    await heading(approved)
    expect(router.state.location.pathname).toMatch(orderPath(approved))
    await router.navigate(-1)
    expect(await screen.findByRole('table', { name: 'Notes' })).toBeInTheDocument()
  })

  it('lists them when there are several, and opens one on its overview', async () => {
    const { router } = renderRoute(accountPath(submitted.accountNumber, 'orders'))
    const list = within(await screen.findByRole('table', { name: 'Orders' }))
    await userEvent.click(list.getByRole('link', { name: submitted.proposalNumber }))
    await heading(submitted)
    expect(router.state.location.pathname).toBe(orderPath(submitted, 'overview'))
    await userEvent.click(accountLink('Orders'))
    expect(await screen.findByRole('table', { name: 'Orders' })).toBeInTheDocument()
  })
})

describe('An order still to submit', () => {
  it('opens inside its account from the Orders list, with Orders selected', async () => {
    const { router } = renderRoute('/orders')
    await userEvent.type(await screen.findByRole('searchbox'), pending.proposalNumber)
    await userEvent.click(screen.getByRole('link', { name: pending.proposalNumber }))
    await heading(pending)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(nameOf(pending))
    expect(accountLink('Orders')).toHaveAttribute('aria-current', 'page')
    for (const name of ['Next step', 'Accepted Plan', 'Submit Order'])
      expect(screen.getByRole('region', { name })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View Proposal' })).toHaveAttribute('href', proposalPath(pending))
    // Its tabs come once it is submitted.
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    await act(() => router.navigate(orderPath(pending, 'commission')))
    await waitFor(() => expect(router.state.location.pathname).toBe(pendingOrderPath(pending)))
  })

  it('has the Save bar in place of its own while the note is not saved', async () => {
    renderRoute(pendingOrderPath(pending))
    await heading(pending)
    const footer = () => screen.queryByRole('group', { name: 'Proposal actions' })
    expect(footer()).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: 'Order Note' }), 'Call first')
    expect(footer()).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    await waitFor(() => expect(footer()).toBeInTheDocument())
    expect(screen.getByRole('textbox', { name: 'Order Note' })).toHaveValue('Call first')
  })

  it('stays in the account, and gets its tabs, when submitted', async () => {
    const { router } = renderRoute(pendingOrderPath(pending))
    await heading(pending)
    const steps = within(screen.getByRole('region', { name: 'Submit Order' }))
    await userEvent.click(steps.getByRole('button', { name: 'Submit Order' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Order Approval Acknowledgement' }))
    await userEvent.click(dialog.getByRole('button', { name: 'Acknowledge and Submit' }))
    expect(await screen.findByText('Order submitted.')).toBeInTheDocument()
    expect(await screen.findByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')
    expect(router.state.location.pathname).toBe(orderPath(pending))
    expect(accountLink('Orders')).toHaveAttribute('aria-current', 'page')
    // It can still be canceled from here, which takes the order with it.
    await userEvent.click(screen.getByRole('button', { name: 'Cancel Proposal' }))
    const cancel = within(await screen.findByRole('dialog', { name: 'Cancel this proposal?' }))
    await userEvent.click(cancel.getByRole('button', { name: 'Cancel Proposal' }))
    await waitFor(() => expect(router.state.location.pathname).toBe(proposalPath(pending)))
  }, 20_000)
})

describe('Links to an order', () => {
  it('opens every order inside its account', async () => {
    renderRoute('/orders')
    await userEvent.type(await screen.findByRole('searchbox'), pending.proposalNumber)
    expect(screen.getByRole('link', { name: pending.proposalNumber })).toHaveAttribute(
      'href',
      pendingOrderPath(pending),
    )
    await userEvent.click(screen.getByRole('tab', { name: /^Submitted/ }))
    await userEvent.type(screen.getByRole('searchbox'), approved.proposalNumber)
    expect(screen.getByRole('link', { name: approved.proposalNumber })).toHaveAttribute(
      'href',
      orderPath(approved, 'commission'),
    )
  })

  it('opens from the proposal once submitted', async () => {
    renderRoute(proposalPath(submitted))
    expect(await screen.findByRole('link', { name: 'View Order' })).toHaveAttribute(
      'href',
      orderPath(submitted),
    )
  })
})

describe('Sample orders', () => {
  const details = orders.filter((o) => o.submittedOn).map(detailOf)

  it('have nothing done in the future, or finished before it was submitted', () => {
    for (const { order, progress } of details)
      for (const [id, value] of Object.entries(progress)) {
        if (!id.endsWith('.done')) continue
        expect(new Date(value!) <= today, `${order.proposalNumber} ${id}`).toBe(true)
        expect(value! >= order.submittedOn!, `${order.proposalNumber} ${id}`).toBe(true)
      }
  })

  it('are paid for a milestone only once everything in it has happened', () => {
    for (const { order, progress, commission } of details)
      for (const payment of commission!.payments.filter(countsAsPaid))
        for (const [fact] of milestones.find((m) => m.id === payment.appliedTo)!.dates) {
          if (progress[fact.split('.')[0]] === 'Not Needed') continue
          expect(progress[fact] !== undefined, `${order.proposalNumber} ${fact}`).toBe(true)
          expect(progress[fact]! <= payment.postedOn, `${order.proposalNumber} ${fact}`).toBe(true)
        }
  })

  it('have payments and a price that add up', () => {
    for (const { commission: c } of details) {
      const paid = c!.payments.filter(countsAsPaid).reduce((sum, p) => sum + p.amount, 0)
      expect(paid).toBe(c!.paid)
      expect(c!.systemCost + c!.markup + c!.cos + c!.financeCost - c!.discount).toBe(c!.salesPrice)
    }
  })
})
