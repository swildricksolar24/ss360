import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { every } from '../../mocks/data/everyDealer'
import { sales } from '../../mocks/data/dealer'
import { formatCurrency } from '../../lib/format'
import { countsAsPaid } from '../orders/countsAsPaid'
import { renderRoute } from '../../test/renderRoute'

const net = (rows: typeof sales.summary) => formatCurrency(rows.reduce((sum, c) => sum + c.netCommission, 0))
const paid = sales.summary.filter((c) => c.status === 'Paid')
const netCard = () => screen.getByText('Net commission').parentElement
const tab = (name: RegExp) => userEvent.click(screen.getByRole('tab', { name }))

it('filters commissions by status, and the totals follow', async () => {
  expect(paid.length).toBeGreaterThan(1)
  expect(paid.length).toBeLessThan(sales.summary.length)
  renderRoute('/sales')
  await screen.findByRole('table', { name: 'Commission summary' })
  expect(netCard()).toHaveTextContent(net(sales.summary))

  await userEvent.click(screen.getByRole('combobox', { name: 'Commission Status' }))
  expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
    'All',
    'Pending',
    'Partially Paid',
    'Paid',
  ])
  await userEvent.click(screen.getByRole('option', { name: 'Paid' }))
  const shown = within(screen.getByRole('table', { name: 'Commission summary' }))
    .getAllByRole('link')
    .map((l) => l.textContent)
  expect(shown).toHaveLength(Math.min(paid.length, 10))
  expect(paid.map((c) => c.agreementNumber)).toEqual(expect.arrayContaining(shown))
  expect(netCard()).toHaveTextContent(net(paid))

  // Entries has no status filter, so its totals leave it out. It's still set on the way back.
  await tab(/^Entries/)
  expect(screen.queryByRole('combobox', { name: 'Commission Status' })).not.toBeInTheDocument()
  expect(netCard()).toHaveTextContent(net(sales.summary))
  await tab(/^Summary/)
  expect(netCard()).toHaveTextContent(net(paid))

  await userEvent.click(screen.getByRole('button', { name: 'Clear All' }))
  expect(screen.getByRole('combobox', { name: 'Commission Status' })).toHaveTextContent('All')
  expect(netCard()).toHaveTextContent(net(sales.summary))
})

const pick = async (filter: string, choice: string) => {
  await userEvent.click(screen.getByRole('combobox', { name: filter }))
  await userEvent.click(screen.getByRole('option', { name: choice }))
}

it("filters commissions by their order's status, together with their own", async () => {
  const approved = new Set(
    every.orders.filter((o) => o.orderStatus === 'Approved').map((o) => o.proposalNumber),
  )
  const both = paid.filter((c) => approved.has(c.proposalNumber))
  const ofApproved = sales.summary.filter((c) => approved.has(c.proposalNumber))
  expect(both.length).toBeLessThan(ofApproved.length)
  renderRoute('/sales')
  await screen.findByRole('table', { name: 'Commission summary' })
  await pick('Order Status', 'Approved')
  expect(screen.getByRole('tab', { name: `Summary (${ofApproved.length})` })).toBeInTheDocument()
  expect(netCard()).toHaveTextContent(net(ofApproved))
  await pick('Commission Status', 'Paid')
  expect(screen.getByRole('tab', { name: `Summary (${both.length})` })).toBeInTheDocument()
  expect(netCard()).toHaveTextContent(net(both))
  await userEvent.click(screen.getByRole('button', { name: 'Clear All' }))
  expect(screen.getByRole('tab', { name: `Summary (${sales.summary.length})` })).toBeInTheDocument()
})

it("filters entries by live's payment types, which leaves the totals alone", async () => {
  const backCharges = sales.entries.filter((e) => e.type === 'Back Charge')
  renderRoute('/sales')
  await screen.findByRole('table', { name: 'Commission summary' })
  await tab(/^Entries/)
  await userEvent.click(screen.getByRole('combobox', { name: 'Payment Type' }))
  expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
    'All',
    'Adjustment',
    'Advance',
    'Back Charge',
    'Due',
  ])
  await userEvent.click(screen.getByRole('option', { name: 'Back Charge' }))
  expect(screen.getByRole('tab', { name: `Entries (${backCharges.length})` })).toBeInTheDocument()
  const table = within(screen.getByRole('table', { name: 'Commission entries' }))
  expect(table.getAllByText('Back Charge')).toHaveLength(backCharges.length)
  expect(netCard()).toHaveTextContent(net(sales.summary))
  await userEvent.click(screen.getByRole('button', { name: 'Clear All' }))
  expect(screen.getByRole('tab', { name: `Entries (${sales.entries.length})` })).toBeInTheDocument()
})

it('has entries that add up to what each commission has been paid', () => {
  for (const c of every.commissions) {
    const paidIn = every.entries.filter((e) => e.agreementNumber === c.agreementNumber && countsAsPaid(e))
    expect(
      paidIn.reduce((sum, e) => sum + e.amount, 0),
      c.agreementNumber,
    ).toBe(c.paid)
  }
  expect(new Set(every.entries.map((e) => e.id)).size).toBe(every.entries.length)
})
