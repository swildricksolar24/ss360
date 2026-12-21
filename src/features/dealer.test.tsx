import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { accounts, dashboard, orders, users } from '../mocks/data/dealer'
import { server } from '../mocks/node'
import { renderRoute } from '../test/renderRoute'

/** Rows in a table, not counting the header row. */
const bodyRows = (table: HTMLElement) => within(table).getAllByRole('row').slice(1)

describe('Dealer dashboard', () => {
  it('lists the selected card and explains it', async () => {
    renderRoute('/dashboard')
    const attention = await screen.findByRole('button', { name: /Order submitted, requires attention/ })
    expect(attention).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/issue with either Documents or Engineering/)).toBeInTheDocument()

    const manual = screen.getByRole('button', { name: /Proposals must be manually accepted/ })
    await userEvent.click(manual)
    expect(manual).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/must be accepted by hand/)).toBeInTheDocument()
    const expected = dashboard.rows.filter((r) => r.filters.includes('manualAccept')).length
    const list = screen.getByRole('list', { name: 'Proposals must be manually accepted' })
    expect(within(list).getAllByRole('link')).toHaveLength(expected)
  })

  it('lists what needs the dealer, with a way to act on each', async () => {
    renderRoute('/dashboard')
    const needs = dashboard.rows.filter(
      (r) => r.filters.includes('requiresAttention') || r.filters.includes('documentsNotSent'),
    )
    expect(await screen.findByText(`${needs.length} things need you today.`)).toBeInTheDocument()
    const first = dashboard.rows.find((r) => r.filters.includes('requiresAttention'))!
    expect(
      screen.getByRole('heading', { level: 3, name: `Fix the order for ${first.accountName}` }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Fix order' })[0]).toHaveAttribute(
      'href',
      `/accounts/${first.accountNumber}/orders`,
    )
    expect(screen.getAllByRole('link', { name: 'Send documents' }).length).toBeGreaterThan(0)
  })

  it('says when a form is not rebuilt yet', async () => {
    renderRoute('/dashboard')
    await userEvent.click(await screen.findByRole('button', { name: 'Add Account' }))
    expect(await screen.findByText(/"Add Account" is being rebuilt/)).toBeInTheDocument()
  })

  it('shows an error with a retry when the data fails to load', async () => {
    server.use(http.get('/api/dashboard', () => new HttpResponse(null, { status: 500 })))
    renderRoute('/dashboard')
    expect(await screen.findByText(/Couldn't load the dashboard/, {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})

describe('Accounts', () => {
  it('lists accounts with a count, searches, and opens one', async () => {
    const { router } = renderRoute('/accounts')
    expect(await screen.findByRole('heading', { level: 1, name: 'Accounts' })).toBeInTheDocument()
    expect(screen.getByText(`${accounts.length} total`)).toBeInTheDocument()
    expect(screen.getByText(`Showing 1 to 10 of ${accounts.length} entries`)).toBeInTheDocument()

    const target = accounts[3]
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search accounts' }), target.name)
    const table = screen.getByRole('table', { name: 'Accounts' })
    expect(bodyRows(table)).toHaveLength(1)
    await userEvent.click(within(table).getByRole('link', { name: target.accountNumber }))

    expect(router.state.location.pathname).toBe(`/accounts/${target.accountNumber}/overview`)
    expect(await screen.findByRole('heading', { level: 1, name: target.name })).toBeInTheDocument()
  })

  it('clears the search and status filter with "Clear All"', async () => {
    renderRoute('/accounts')
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search accounts' }), 'zzz')
    expect(screen.getByText('No data found')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Clear All' }))
    expect(screen.getByRole('searchbox', { name: 'Search accounts' })).toHaveValue('')
    expect(screen.queryByRole('button', { name: 'Clear All' })).not.toBeInTheDocument()
  })
})

describe('Account page', () => {
  const account = accounts[0]

  it('shows every section on one page, with a menu that links to each', async () => {
    const { router } = renderRoute(`/accounts/${account.accountNumber}`)
    expect(await screen.findByRole('heading', { level: 1, name: account.name })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/accounts/${account.accountNumber}/overview`)
    expect(screen.getByText(new RegExp(account.email))).toBeInTheDocument()
    for (const name of [
      'Where it stands',
      /^Proposals/,
      /^Orders/,
      'Site and utility',
      /^Files and notes/,
      /^Activity/,
      'Contacts and referrals',
    ])
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Progress' })).toBeInTheDocument()

    const menu = screen.getByRole('navigation', { name: 'Account sections' })
    await userEvent.click(within(menu).getByRole('link', { name: /^Activity/ }))
    expect(router.state.location.pathname).toBe(`/accounts/${account.accountNumber}/activity`)
    expect(within(menu).getByRole('link', { name: /^Activity/ })).toHaveAttribute('aria-current', 'location')
    expect(screen.getByText(/Account created/)).toBeInTheDocument()
  })

  it('sends the old tab addresses to their section', async () => {
    const { router } = renderRoute(`/accounts/${account.accountNumber}/referrals`)
    expect(await screen.findByRole('heading', { level: 1, name: account.name })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/accounts/${account.accountNumber}/people`)
  })

  it('leads with an order that needs changes', async () => {
    const order = orders.find((o) => o.orderStatus === 'Requires Attention')!
    renderRoute(`/accounts/${order.accountNumber}`)
    expect(
      await screen.findByRole('heading', { level: 3, name: 'The order needs changes' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See the order' })).toHaveAttribute(
      'href',
      `/accounts/${order.accountNumber}/orders`,
    )
  })
})

describe('Orders', () => {
  it('splits orders into Pending Submission and Submitted', async () => {
    renderRoute('/orders')
    const pending = orders.filter((o) => o.orderStatus === 'Pending Submission').length
    const submitted = orders.length - pending
    const pendingTab = await screen.findByRole('tab', { name: `Pending Submission (${pending})` })
    expect(pendingTab).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('tab', { name: `Submitted (${submitted})` }))
    expect(screen.getByRole('table', { name: 'Submitted orders' })).toBeInTheDocument()
  })
})

describe('Users', () => {
  it('shows active users until "Inactive" is picked', async () => {
    renderRoute('/users')
    const table = await screen.findByRole('table', { name: 'Users' })
    expect(bodyRows(table)).toHaveLength(users.filter((u) => u.status === 'Active').length)
    await userEvent.click(screen.getByRole('combobox', { name: 'Status' }))
    await userEvent.click(screen.getByRole('option', { name: 'Inactive' }))
    expect(bodyRows(screen.getByRole('table', { name: 'Users' }))).toHaveLength(
      users.filter((u) => u.status === 'Inactive').length,
    )
  })
})

describe('Reports', () => {
  it('switches between a monthly and an annual report', async () => {
    renderRoute('/reports')
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Generate Sales Report' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Month')).toHaveValue('2026-12')
    await userEvent.click(screen.getByRole('button', { name: 'Annually' }))
    expect(screen.getByRole('combobox', { name: 'Year' })).toHaveTextContent('2026')
  })
})

describe('Other Dealer pages', () => {
  it.each([
    ['/sites', 'Sites'],
    ['/proposals', 'Proposals'],
    ['/sales', 'Sales'],
    ['/resources', 'Resources'],
  ])('%s loads its table', async (path, title) => {
    renderRoute(path)
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.getAllByRole('table').length).toBeGreaterThan(0)
  })
})
