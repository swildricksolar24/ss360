import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadExcel } from '../lib/excel'
import { accountPath, orderPath, proposalPath } from '../lib/paths'
import { dealershipOf, dealershipOfUser } from '../mocks/data/dealerships'
import { every } from '../mocks/data/everyDealer'
import { documentsSent } from './orders/orderColumns'
import { renderRoute } from '../test/renderRoute'
import { rememberUser, signedInUser } from './auth/signedInUser'
import { openRequests } from '../test/accountRequests'

// jsdom can't download files, so the tests read what would have been saved.
vi.mock('../lib/excel', () => ({ downloadExcel: vi.fn(() => Promise.resolve()) }))

const h1 = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name })
const table = (name: string) => screen.findByRole('table', { name })
const press = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const menuOf = async (of: string) => {
  await press(`Actions for ${of}`)
  return within(await screen.findByRole('menu'))
}
const headers = async (name: string) =>
  within(await table(name))
    .getAllByRole('columnheader')
    .map((th) => th.textContent!.trim())
    .filter((text) => text && !/^(Select|Actions)/.test(text))
const off = (item: HTMLElement) => item.getAttribute('aria-disabled') === 'true'
const theirs = ['D1001', 'D1002']
const isTheirs = (accountNumber: string) => theirs.includes(dealershipOf(accountNumber).id)
const orders = every.orders.filter((o) => isTheirs(o.accountNumber))
const pending = orders.filter((o) => o.orderStatus === 'Pending Submission')

beforeEach(() => rememberUser('sam.whitaker@example.com'))

describe('what a DRM can open', () => {
  it('is picked from the profile menu, and has its own menu', async () => {
    rememberUser('dana.dealer@example.com')
    renderRoute('/dashboard')
    await press('Your profile')
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /Sam Whitaker/ }))
    await screen.findByRole('button', { name: /Documents not sent/ })
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    // As on live, no Settings. Icons are named by aria-label.
    expect(nav.getAllByRole('link').map((l) => l.getAttribute('aria-label'))).toEqual([
      'Dashboard',
      'Installer Chat',
      'Accounts',
      'Sites',
      'Proposals',
      'Orders',
      'Sales',
      'Reports',
      'Resources',
      'Users',
    ])
  })

  it('leaves out Request and Settings', async () => {
    for (const path of ['/requests', '/settings']) {
      const { router, unmount } = renderRoute(path)
      await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
      unmount()
    }
    renderRoute('/dashboard')
    await press(/^Your profile/)
    const items = (await screen.findAllByRole('menuitem')).map((i) => i.textContent)
    expect(items).toContain('Support')
    expect(items).toContain('Software Update')
    expect(items).not.toContain('Settings')
  })

  it("shows only their own dealers' records", async () => {
    for (const path of ['accounts', 'sites', 'proposals', 'orders']) {
      const rows = (await (await fetch(`/api/${path}`)).json()) as { accountNumber: string }[]
      expect([...new Set(rows.map((r) => dealershipOf(r.accountNumber).id))].sort()).toEqual(theirs)
    }
    const [other] = every.accounts.filter((a) => !isTheirs(a.accountNumber))
    expect((await fetch(`/api/accounts/${other.accountNumber}`)).status).toBe(404)
    const users = (await (await fetch('/api/users')).json()) as { id: string }[]
    // One of their dealers has stopped selling.
    expect([...new Set(users.map((u) => dealershipOfUser(u.id).id))].sort()).toEqual([...theirs, 'D1004'])
  })

  it("can't do the office's work", async () => {
    const [submitted] = orders.filter((o) => o.orderStatus === 'Pending Review')
    const post = (path: string) => fetch(`/api/${path}`, { method: 'POST', body: '{}' })
    const answers = await Promise.all([
      fetch('/api/office-dashboard'),
      fetch('/api/processors'),
      fetch('/api/design-requests'),
      post('orders/cancel'),
      post('orders/hold'),
      post(`orders/${submitted.proposalNumber}/checklist`),
      post('accounts'),
      post('accounts/status'),
      post(`accounts/${submitted.accountNumber}/sites`),
    ])
    expect(answers.map((a) => a.status)).toEqual(answers.map(() => 403))
    rememberUser('olive.porter@example.com')
    expect((await fetch('/api/drm-dashboard')).status).toBe(403)
  })
})

describe('the DRM dashboard', () => {
  it('counts what each card lists', async () => {
    renderRoute('/dashboard')
    const cards: [RegExp, string, number][] = [
      [/Documents not sent/, 'Documents not sent', pending.filter((o) => !documentsSent(o)).length],
      [/Orders ready to submit/, 'Orders ready to submit', pending.filter(documentsSent).length],
      [
        /requires attention/,
        'Order submitted requires attention',
        orders.filter((o) => o.orderStatus === 'Attention Required').length,
      ],
      [
        /manually accepted/,
        'Proposals must be manually accepted',
        every.proposals.filter((p) => p.status === 'Sent' && isTheirs(p.accountNumber)).length,
      ],
    ]
    for (const [card, name, count] of cards) {
      expect(count).toBeGreaterThan(0)
      const button = await screen.findByRole('button', { name: card })
      expect(button).toHaveTextContent(String(count))
      await userEvent.click(button)
      expect(within(await table(name)).getAllByRole('row')).toHaveLength(count + 1)
    }
  })

  it('adds up the commissions it lists', async () => {
    renderRoute('/dashboard')
    const card = await screen.findByRole('button', { name: /Sales commissions/ })
    await userEvent.click(card)
    const amounts = within(await table('Sales commissions Last 15 days')).getAllByText(/^\$/)
    const cents = (text: string) => Number(text.replace(/[^\d.]/g, ''))
    const total = amounts.reduce((sum, cell) => sum + cents(cell.textContent!), 0)
    expect(total).toBeGreaterThan(0)
    expect(cents(/\$[\d,.]+/.exec(card.textContent!)![0])).toBe(total)
  })

  it('finds a customer and opens the account', async () => {
    const account = every.accounts.find((a) => dealershipOf(a.accountNumber).id === 'D1002')!
    const { router } = renderRoute('/dashboard')
    await userEvent.type(await screen.findByRole('combobox', { name: /^Search accounts/ }), account.name)
    await userEvent.click(
      await screen.findByRole('option', { name: new RegExp(`Account #${account.accountNumber}`) }),
    )
    expect(await h1(account.name)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(accountPath(account.accountNumber, 'details'))
  })

  it('has a row menu on the orders to submit', async () => {
    const [ready] = pending.filter(documentsSent)
    renderRoute('/dashboard')
    await press(/Orders ready to submit/)
    const menu = await menuOf(ready.proposalNumber)
    expect(menu.getAllByRole('menuitem').map((i) => i.textContent)).toEqual([
      'Submit Order',
      'Cancel Proposal',
      'View Proposal',
      'View Proposal History',
    ])
    await userEvent.click(menu.getByRole('menuitem', { name: 'View Proposal History' }))
    expect(await screen.findByRole('dialog', { name: /History/ })).toBeInTheDocument()
  })
})

describe("the DRM's other pages", () => {
  it('starts Orders on those still to submit, with nothing to assign', async () => {
    renderRoute('/orders')
    expect((await screen.findAllByRole('tab')).map((t) => t.textContent)).toEqual([
      expect.stringMatching(/^Pending Submission/),
      expect.stringMatching(/^Submitted/),
    ])
    expect(await headers('Orders pending submission')).not.toContain('Proposal Type')
    await userEvent.click(screen.getByRole('tab', { name: /^Submitted/ }))
    expect(await headers('Submitted orders')).toEqual([
      'Agreement #',
      'Account Rep',
      'Name',
      'Submitted',
      'Order Status',
      'Document Status',
      'Engineering Status',
    ])
    expect(screen.queryByRole('button', { name: /^Actions for/ })).not.toBeInTheDocument()
  })

  it("opens an order with the dealer's tabs and no office footer", async () => {
    const [order] = orders.filter((o) => o.orderStatus === 'Under Review')
    renderRoute(orderPath(order, 'overview'))
    expect((await screen.findAllByRole('tab')).map((t) => t.textContent)).toEqual([
      'Commission',
      'Overview',
      'Processing Checklist',
      'Project Management',
    ])
    expect(screen.queryByRole('group', { name: 'Order actions' })).not.toBeInTheDocument()
  })

  it("switches off what live doesn't let a DRM do with accounts", async () => {
    const account = every.accounts.find((a) => a.status === 'Active' && isTheirs(a.accountNumber))!
    renderRoute('/accounts')
    expect(await screen.findByRole('button', { name: 'Add Account' })).toBeDisabled()
    await userEvent.type(screen.getByRole('searchbox'), account.accountNumber)
    const menu = await menuOf(account.accountNumber)
    expect(off(menu.getByRole('menuitem', { name: 'Deactivate' }))).toBe(true)
    expect(off(menu.getByRole('menuitem', { name: 'Transfer' }))).toBe(false)
  })

  it('can only look at a proposal and its history from the list', async () => {
    const proposal = every.proposals.find((p) => p.status === 'Accepted' && isTheirs(p.accountNumber))!
    renderRoute('/proposals')
    await userEvent.type(await screen.findByRole('searchbox'), proposal.proposalNumber)
    const menu = await menuOf(proposal.proposalNumber)
    expect(
      menu
        .getAllByRole('menuitem')
        .filter((i) => !off(i))
        .map((i) => i.textContent),
    ).toEqual(['History'])
  })

  it("has live's columns on Sales and Reports", async () => {
    const { unmount } = renderRoute('/sales')
    const sales = await headers('Commission summary')
    expect(sales).toContain('Site Company Name')
    expect(sales).not.toContain('Submit Date')
    expect(sales).not.toContain('Approve Date')
    unmount()
    renderRoute('/reports')
    expect(await headers('Sales report details')).toHaveLength(14)
    expect(screen.getByRole('combobox', { name: /Dealer/ })).toBeInTheDocument()
  })

  it('exports the sales report to Excel, by month and by year', async () => {
    vi.mocked(downloadExcel).mockClear()
    const projects = every.projects.filter((p) => isTheirs(p.accountNumber))
    const inYear = projects.filter((p) => p.approvedOn.startsWith('2026'))
    const inMonth = inYear.filter((p) => p.approvedOn.startsWith('2026-12'))
    const exportIt = async () => {
      await press('Actions')
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Export To Excel' }))
    }
    renderRoute('/reports')
    await table('Sales report details')
    await exportIt()
    expect(
      await screen.findByText(/^Sales report December 2026\.xlsx downloaded with \d+ rows?$/),
    ).toBeVisible()
    const [name, month] = vi.mocked(downloadExcel).mock.calls[0]
    expect(name).toBe('Sales report December 2026.xlsx')
    expect(month.columns).toHaveLength(14)
    expect(month.rows).toHaveLength(inMonth.length)
    const paid = month.columns.findIndex((c) => c.label === 'Paid')
    expect(month.total?.[0]).toBe('Total')
    expect(month.total?.[paid]).toBeCloseTo(inMonth.reduce((sum, p) => sum + p.paid, 0))

    await press('Annually')
    await table('Report summary')
    await exportIt()
    await waitFor(() => expect(downloadExcel).toHaveBeenCalledTimes(2))
    const [yearName, year] = vi.mocked(downloadExcel).mock.calls[1]
    expect(yearName).toBe('Sales report 2026.xlsx')
    expect(year.rows).toHaveLength(new Set(inYear.map((p) => p.approvedOn.slice(0, 7))).size)
  })

  it("can't add a site or a referral", async () => {
    const account = every.accounts.find((a) => isTheirs(a.accountNumber))!
    renderRoute(accountPath(account.accountNumber, 'referrals'))
    await table('Referrals')
    expect(screen.getByRole('button', { name: 'Add Site' })).toBeDisabled()
    await userEvent.hover(screen.getByRole('button', { name: 'Add Site' }).parentElement!)
    expect(await screen.findByRole('tooltip')).toHaveTextContent("Your role can't add a site.")
    expect(screen.queryByRole('button', { name: 'Add Referral' })).not.toBeInTheDocument()
  })

  it('has no design request or survey complete on an account', async () => {
    const account = every.accounts.find((a) => isTheirs(a.accountNumber))!
    renderRoute(accountPath(account.accountNumber, 'details'))
    const requests = await openRequests()
    expect(requests.getByRole('menuitem', { name: 'Survey Request' })).toBeInTheDocument()
    for (const name of ['Design Request', 'Site Survey Complete', 'Design Studio'])
      expect(screen.queryByText(name)).not.toBeInTheDocument()
  })

  it('completes a design from the proposal', async () => {
    const proposal = every.proposals.find((p) => p.status === 'Created' && isTheirs(p.accountNumber))!
    renderRoute(proposalPath(proposal))
    expect(await screen.findByRole('button', { name: 'Design Complete' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Design Request' })).not.toBeInTheDocument()
    await press(/^More actions$/)
    expect(await screen.findByRole('menuitem', { name: 'Request Site Survey' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Design Request Support' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Design Complete' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Site Survey Complete' })).not.toBeInTheDocument()
  })

  it("isn't offered to notify themself about a note", async () => {
    const account = every.accounts.find((a) => isTheirs(a.accountNumber))!
    renderRoute(accountPath(account.accountNumber, 'notes'))
    await press('Add Note')
    const form = within(await screen.findByRole('dialog', { name: 'Add Note' }))
    const notify = within(form.getByRole('group', { name: 'Notify' }))
    expect(notify.getAllByRole('button').map((chip) => chip.textContent)).toEqual([
      'Installer',
      'Dealer',
      'Energy Consultant',
    ])
  })

  it('lists their dealers and teams, and signs in as a dealer', async () => {
    renderRoute('/users')
    const list = await table('Users')
    expect(within(list).queryByText('Sam Whitaker')).not.toBeInTheDocument()
    const rep = await menuOf('Drew Halloran')
    expect(off(rep.getByRole('menuitem', { name: 'View' }))).toBe(true)
    expect(off(rep.getByRole('menuitem', { name: 'Login as Dealer' }))).toBe(true)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    await userEvent.click((await menuOf('Rafe Winslow')).getByRole('menuitem', { name: 'Login as Dealer' }))
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Login as Dealer' }),
    )
    await waitFor(() => expect(signedInUser()).toMatchObject({ role: 'Dealer', dealerId: 'D1002' }))
  })

  it('can only message their own dealers and teams at once', async () => {
    const send = (contactIds: string[]) =>
      fetch('/api/chat/campaigns', {
        method: 'POST',
        body: JSON.stringify({ id: crypto.randomUUID(), name: 'Hello', text: 'Hi', files: [], contactIds }),
      })
    const active = every.users.filter((u) => u.status === 'Active')
    const mine = active.find((u) => dealershipOfUser(u.id).id === 'D1002')!
    const other = active.find((u) => dealershipOfUser(u.id).id === 'D1003')!
    expect((await send([mine.id, other.id])).status).toBe(400)
    expect((await send([mine.id])).status).toBe(204)
    const sent = (await (await fetch('/api/chat/campaigns')).json()) as { name: string }[]
    expect(sent.map((c) => c.name)).toEqual(['Hello', 'Utility packets'])
  })

  it('keeps their chats apart from the office’s', async () => {
    const lastFromDana = async () =>
      (
        (await (await fetch('/api/chat/people')).json()) as { name: string; lastMessage: { text: string } }[]
      ).find((p) => p.name === 'Dana Dealer')!.lastMessage.text
    expect(await lastFromDana()).toContain('@Sam Whitaker')
    rememberUser('olive.porter@example.com')
    expect(await lastFromDana()).toContain('@Olive Porter')
  })
})
