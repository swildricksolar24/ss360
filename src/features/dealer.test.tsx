import { fireEvent, act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import {
  accountDetail,
  accounts,
  dashboard,
  orders,
  proposals,
  salesReport,
  users,
} from '../mocks/data/dealer'
import { formatDollars } from '../lib/format'
import { server } from '../mocks/node'
import { accountLink } from '../test/accountMenu'
import { pickFilter } from '../test/pickFilter'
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
      `/accounts/${first.accountNumber}/proposals/${first.proposalNumber}`,
    )
    expect(screen.getAllByRole('link', { name: 'Send documents' }).length).toBeGreaterThan(0)
  })

  it('says when a form is not rebuilt yet', async () => {
    renderRoute('/accounts/C1000130/details')
    await userEvent.click(await screen.findByRole('button', { name: 'STF Credit Check' }))
    expect(await screen.findByText(/"STF Credit Check" is being rebuilt/)).toBeInTheDocument()
  })

  it('shows an error with a retry when the data fails to load', async () => {
    server.use(http.get('/api/dashboard', () => new HttpResponse(null, { status: 500 })))
    renderRoute('/dashboard')
    expect(await screen.findByText(/Couldn't load the dashboard/, {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})

describe('Accounts', () => {
  it('lists active accounts under the heading, searches, and opens one', async () => {
    const { router } = renderRoute('/accounts')
    expect(await screen.findByRole('heading', { level: 1, name: 'Accounts' })).toBeInTheDocument()
    // No total by the heading, and no breadcrumb over it.
    expect(screen.queryByText(/ total$/)).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).not.toBeInTheDocument()
    const active = accounts.filter((a) => a.status === 'Active').length
    expect(active).toBeLessThan(accounts.length)
    expect(screen.getByText(`Showing 1 to 10 of ${active} entries`)).toBeInTheDocument()
    await pickFilter('All')
    expect(screen.getByText(`Showing 1 to 10 of ${accounts.length} entries`)).toBeInTheDocument()

    const target = accounts[3]
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search accounts' }), target.name)
    const table = screen.getByRole('table', { name: 'Accounts' })
    expect(bodyRows(table)).toHaveLength(1)
    await userEvent.click(within(table).getByRole('link', { name: target.accountNumber }))

    expect(router.state.location.pathname).toBe(`/accounts/${target.accountNumber}/details`)
    expect(await screen.findByRole('heading', { level: 1, name: target.name })).toBeInTheDocument()
  })

  it('sorts by status, both ways', async () => {
    renderRoute('/accounts')
    const table = await screen.findByRole('table', { name: 'Accounts' })
    await pickFilter('All')
    const first = () => bodyRows(table)[0]
    const status = within(table).getByRole('button', { name: 'Status' })

    await userEvent.click(status)
    expect(within(first()).getByText('Active')).toBeInTheDocument()
    await userEvent.click(status)
    expect(within(first()).getByText('Inactive')).toBeInTheDocument()
  })

  it('filters from the Filter box, marks Filter as in use, and clears it with the ×', async () => {
    renderRoute('/accounts')
    const table = await screen.findByRole('table', { name: 'Accounts' })
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }))
    const box = await screen.findByRole('dialog', { name: 'Filter accounts' })
    const inactive = accounts.filter((a) => a.status === 'Inactive')
    await userEvent.click(within(box).getByRole('button', { name: `Inactive ${inactive.length}` }))
    await userEvent.keyboard('{Escape}')

    expect(bodyRows(table)).toHaveLength(inactive.length)
    expect(screen.getByRole('button', { name: 'Filter, 1 in use' })).toBeInTheDocument()
    // No chips under the tools: the Filter box shows what is picked.
    expect(screen.queryByText('Status: Inactive')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByRole('button', { name: 'Filter' })).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument()
    expect(bodyRows(table)).toHaveLength(10)
  })
})

describe('Table checkboxes', () => {
  it('checks lines, keeps them checked through a search, and clears them', async () => {
    renderRoute('/accounts')
    const table = await screen.findByRole('table', { name: 'Accounts' })
    // One per line, and "select all" at the top.
    const lines = () => within(table).getAllByRole('checkbox', { name: /^Select (?!all)/ })
    expect(lines()).toHaveLength(bodyRows(table).length)

    const [first, second] = lines()
    const name = first.getAttribute('aria-label')!
    await userEvent.click(first)
    await userEvent.click(second)
    expect(screen.getByText('2 selected')).toBeInTheDocument()

    const search = screen.getByRole('searchbox', { name: 'Search accounts' })
    await userEvent.type(search, 'zzz')
    expect(screen.getByText('2 selected')).toBeInTheDocument()
    await userEvent.clear(search)
    expect(screen.getByRole('checkbox', { name })).toBeChecked()

    await userEvent.click(screen.getByRole('button', { name: 'Clear selection' }))
    expect(screen.getByRole('checkbox', { name })).not.toBeChecked()
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument()
  })

  it('checks every line the search shows from the top, on every page', async () => {
    renderRoute('/accounts')
    const table = await screen.findByRole('table', { name: 'Accounts' })
    const all = within(table).getByRole('checkbox', { name: 'Select all accounts' })
    await pickFilter('All')
    await userEvent.click(all)
    expect(screen.getByText(`${accounts.length} selected`)).toBeInTheDocument()
    await userEvent.click(within(table).getAllByRole('checkbox', { name: /^Select (?!all)/ })[0])
    expect(all).toHaveAttribute('data-indeterminate', 'true')
    await userEvent.click(all)
    expect(all).toBeChecked()
    await userEvent.click(all)
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument()
  })

  it('sorts from the Sort box by chips, marks it, and puts it back with the ×', async () => {
    renderRoute('/sites')
    const table = await screen.findByRole('table', { name: 'Sites' })
    // Starts in its own order, newest first, so Sort isn't marked.
    expect(screen.queryByRole('button', { name: 'Reset sort' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^Sort/ }))
    const box = await screen.findByRole('dialog', { name: 'Sort sites' })
    await userEvent.click(
      within(within(box).getByRole('group', { name: 'Sort by' })).getByRole('button', { name: 'Name' }),
    )
    await userEvent.click(within(box).getByRole('button', { name: 'Z–A, high to low' }))
    await userEvent.keyboard('{Escape}')

    const names = () => bodyRows(table).map((r) => within(r).getAllByRole('cell')[2].textContent)
    expect(names()).toEqual([...names()].sort().reverse())
    expect(screen.getByRole('button', { name: 'Sort, by Name, Z–A, high to low' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reset sort' }))
    expect(screen.getByRole('button', { name: 'Sort, by Last Modified, Newest first' })).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Reset sort' })).not.toBeInTheDocument()
  })

  it('offers cards once the table no longer fits, and remembers the choice', async () => {
    // jsdom can't measure, so the card reports a width too narrow for the table.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        report: ResizeObserverCallback
        constructor(report: ResizeObserverCallback) {
          this.report = report
        }
        observe() {
          this.report([{ contentRect: { width: 400 } } as ResizeObserverEntry], this as never)
        }
        disconnect() {}
      },
    )
    const { router } = renderRoute('/accounts')
    await screen.findByRole('table', { name: 'Accounts' })
    const toggle = await screen.findByRole('button', { name: 'Card view' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(toggle)

    expect(screen.queryByRole('table', { name: 'Accounts' })).not.toBeInTheDocument()
    const cards = within(screen.getByRole('list', { name: 'Accounts' })).getAllByRole('listitem')
    expect(cards).toHaveLength(10)
    expect(localStorage.getItem('ss360-view-accounts')).toBe('cards')
    // A card checks like a row, and a click anywhere else on it opens the account.
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all accounts' }))
    const active = accounts.filter((a) => a.status === 'Active').length
    expect(screen.getByText(`${active} selected`)).toBeInTheDocument()
    const link = within(cards[0]).getAllByRole('link')[0]
    await userEvent.click(within(cards[0]).getByText('Phone'))
    expect(router.state.location.pathname).toBe(link.getAttribute('href'))
    vi.unstubAllGlobals()
  })

  it('filters proposals by a custom date range', async () => {
    renderRoute('/proposals')
    const table = await screen.findByRole('table', { name: 'Proposals' })
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }))
    const box = await screen.findByRole('dialog', { name: 'Filter proposals' })
    expect(within(box).queryByLabelText('From')).not.toBeInTheDocument()
    await userEvent.click(within(box).getByRole('button', { name: /^Custom range/ }))
    const range = within(box).getByRole('group', { name: 'Last Modified, custom range' })
    fireEvent.change(within(range).getByLabelText('From'), { target: { value: '2026-12-01' } })
    fireEvent.change(within(range).getByLabelText('To'), { target: { value: '2026-12-15' } })
    await userEvent.keyboard('{Escape}')

    const inside = proposals.filter(
      (p) => p.lastModified.slice(0, 10) >= '2026-12-01' && p.lastModified.slice(0, 10) <= '2026-12-15',
    )
    expect(bodyRows(table)).toHaveLength(Math.min(inside.length, 10))
    expect(screen.getByRole('button', { name: 'Filter, 1 in use' })).toBeInTheDocument()
  })

  it('opens a record from a click anywhere on its line', async () => {
    const { router } = renderRoute('/sites')
    const table = await screen.findByRole('table', { name: 'Sites' })
    const [row] = bodyRows(table)
    const link = within(row).getAllByRole('link')[0]
    await userEvent.click(within(row).getAllByRole('cell')[3])
    expect(router.state.location.pathname + router.state.location.search).toBe(link.getAttribute('href'))
  })
})

describe('Account page', () => {
  const account = accounts[0]

  it('opens on Details, with the live portal tabs in its own menu', async () => {
    const { router } = renderRoute(`/accounts/${account.accountNumber}`)
    expect(await screen.findByRole('heading', { level: 1, name: account.name })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/accounts/${account.accountNumber}/details`)
    expect(screen.getByText(new RegExp(account.email))).toBeInTheDocument()
    const menu = screen.getByRole('navigation', { name: 'Account' })
    expect(within(menu).getAllByRole('link')).toHaveLength(9)
    expect(accountLink('Details')).toHaveAttribute('aria-current', 'page')
    for (const name of ['Where it stands', 'Site address'])
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Progress' })).toBeInTheDocument()

    const requests = screen.getByRole('group', { name: 'Account actions' })
    expect(within(requests).getByRole('link', { name: 'Add Proposal' })).toBeInTheDocument()
    const studio = within(requests).getByRole('link', { name: /^Design Studio/ })
    expect(studio).toHaveAttribute('href', 'https://portal.solartopps.com/dstudio/')
    expect(studio).toHaveAttribute('target', '_blank')
    for (const name of ['Design Request', 'Survey Request', 'STF Credit Check', 'Add Site'])
      expect(within(requests).getByRole('button', { name })).toBeInTheDocument()
  })

  it('shows the site in the live portal Details cards, and says what is missing', async () => {
    renderRoute('/accounts/C1000130/details?site=130-0030-02')
    const address = await screen.findByRole('region', { name: 'Site address 6042 Agave Trl' })
    await waitFor(() => expect(address).toHaveTextContent('Address *6042 Agave Trl'))
    expect(address).toHaveTextContent('CountyNot given')
    // The live portal's required fields, marked while reading too.
    const marked = [...document.querySelectorAll('dt')]
      .map((term) => term.textContent)
      .filter((term) => term?.endsWith('*'))
    expect(marked).toEqual([
      'Address *',
      'City *',
      'State *',
      'Zip *',
      'Utility *',
      'Rate Plan *',
      'Service Rating *',
    ])
    // These are at the top of the page.
    for (const label of ['Site #', 'Type', 'Status', 'Rep'])
      expect(within(address).queryByText(label)).not.toBeInTheDocument()
    const cards = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(cards).toEqual([
      'Where it stands6042 Agave Trl',
      'Site address6042 Agave Trl',
      'Utility',
      'MSP + Install Type',
      'HOA Details',
      'Installation Agreement',
      'Utility Packet Agreement',
    ])
    await userEvent.click(screen.getByRole('combobox', { name: /^Property address/ }))
    await userEvent.click(await screen.findByRole('option', { name: /3318 Cholla St/ }))
    await waitFor(() =>
      expect(screen.getByRole('region', { name: /^Site/ })).toHaveTextContent('Address *3318 Cholla St'),
    )
  })

  it('offers to try again when the site details do not load', async () => {
    server.use(
      http.get('/api/accounts/:account/sites/:site/details', () => new HttpResponse(null, { status: 500 })),
    )
    renderRoute(`/accounts/${account.accountNumber}/details`)
    expect(
      await screen.findByText(/Couldn't load this site's details/, {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit details' })).toBeInTheDocument()
  })

  it('shows one table for each of the other tabs', async () => {
    const detail = accountDetail(account.accountNumber)!
    const { router } = renderRoute(`/accounts/${account.accountNumber}/details`)
    await screen.findByRole('heading', { level: 1 })
    const expected = [
      [
        'proposals',
        'Proposals',
        'Proposal #, Type, kW (DC), Panel, Panel Qty, Battery, Battery Qty, Status, Design Status, Last Modified',
      ],
      [
        'orders',
        'Orders',
        'Proposal #, Type, Plan Name, Submitted On, Document Status, Engineering Status, Order Status',
      ],
      ['files', 'Files', 'Name, Date, Type'],
      ['notes', 'Notes', 'Type, Proposal #, Note, Created by, Modified On'],
      ['activity', 'Activity Log', 'Activity, Modified By, Modified On'],
      ['contacts', 'Contacts', 'Name, Email, Phone, Modified'],
      ['referrals', 'Referrals', 'Name, Phone, Email, Relation, Type, Modified'],
    ] as const
    for (const [id, name, columns] of expected) {
      const link = accountLink(new RegExp(`^${name} \\(${detail[id].length}\\)`))
      await userEvent.click(link)
      expect(router.state.location.pathname).toBe(`/accounts/${account.accountNumber}/${id}`)
      expect(link).toHaveAttribute('aria-current', 'page')
      const [table, ...others] = screen.getAllByRole('table')
      expect(others).toHaveLength(0)
      expect(table).toHaveAccessibleName(name)
      expect(
        within(table)
          .getAllByRole('columnheader')
          .map((h) => h.textContent)
          .join(', '),
      ).toBe(columns)
    }
    expect(screen.queryByText('Where it stands')).not.toBeInTheDocument()
  })

  it.each([
    ['overview', 'details', 'Details'],
    ['people', 'contacts', 'Contacts'],
    ['nonsense', 'details', 'Details'],
  ])('sends /%s to /%s', async (old, now, title) => {
    const { router } = renderRoute(`/accounts/${account.accountNumber}/${old}`)
    await screen.findByRole('heading', { level: 1 })
    expect(accountLink(title)).toHaveAttribute('aria-current', 'page')
    expect(router.state.location.pathname).toBe(`/accounts/${account.accountNumber}/${now}`)
  })

  it('hides canceled proposals until they are asked for', async () => {
    const canceled = proposals.find((p) => p.status === 'Canceled' && p.siteNumber.startsWith('130-'))!
    renderRoute(`/accounts/${canceled.accountNumber}/proposals?site=${canceled.siteNumber}`)
    const link = () => screen.queryByRole('link', { name: canceled.proposalNumber })
    const show = async (option: string) => {
      await userEvent.click(await screen.findByRole('combobox', { name: 'Status' }))
      await userEvent.click(await screen.findByRole('option', { name: option }))
    }
    await screen.findByRole('table', { name: 'Proposals' })
    expect(link()).not.toBeInTheDocument()
    await show('Canceled')
    expect(link()).toBeInTheDocument()
    expect(bodyRows(screen.getByRole('table', { name: 'Proposals' }))).toHaveLength(1)
    await show('All')
    expect(bodyRows(screen.getByRole('table', { name: 'Proposals' }))).toHaveLength(2)
  })

  it('filters files by type', async () => {
    const files = accountDetail('C1000130')!.files
    renderRoute('/accounts/C1000130/files')
    const table = await screen.findByRole('table', { name: 'Files' })
    expect(bodyRows(table)).toHaveLength(files.length)
    await userEvent.click(screen.getByRole('combobox', { name: 'Type' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Utility' }))
    expect(bodyRows(table)).toHaveLength(files.filter((f) => f.type === 'Utility').length)
  })

  it('says so when a tab has nothing in it, but not when a search finds nothing', async () => {
    const empty = accounts.find((a) => accountDetail(a.accountNumber)!.orders.length === 0)!
    renderRoute(`/accounts/${empty.accountNumber}/orders`)
    expect(await screen.findByText(/^No orders yet/)).toBeInTheDocument()
    await userEvent.click(accountLink('Activity Log'))
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search activity log' }), 'zzz')
    expect(screen.getByText('No data found')).toBeInTheDocument()
  })

  it('leads with an order that needs changes', async () => {
    const order = orders.find((o) => o.orderStatus === 'Attention Required')!
    renderRoute(`/accounts/${order.accountNumber}`)
    expect(
      await screen.findByRole('heading', { level: 3, name: 'The order needs changes' }),
    ).toBeInTheDocument()
    expect(accountLink(/^Orders .*needs changes/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See the order' })).toHaveAttribute(
      'href',
      `/accounts/${order.accountNumber}/proposals/${order.proposalNumber}`,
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
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Agreement #',
      'Name',
      'Account Rep',
      'Submitted',
      'Order Status',
      'Document Status',
      'Engineering Status',
    ])
  })

  it('filters submitted orders by status and by date', async () => {
    renderRoute('/orders')
    await userEvent.click(await screen.findByRole('tab', { name: /^Submitted/ }))
    const shown = () => within(screen.getByRole('table', { name: 'Submitted orders' })).getAllByRole('link')
    const flagged = orders.filter((o) => o.orderStatus === 'Attention Required')
    await userEvent.click(screen.getByRole('combobox', { name: 'Order' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Attention Required' }))
    expect(shown()).toHaveLength(flagged.length)
    const latest = flagged
      .map((o) => o.submittedOn!.slice(0, 10))
      .sort()
      .at(-1)!
    fireEvent.change(screen.getByLabelText('Submitted from'), { target: { value: latest } })
    expect(shown()).toHaveLength(flagged.filter((o) => o.submittedOn!.slice(0, 10) === latest).length)
    await userEvent.click(screen.getByRole('button', { name: 'Clear All' }))
    expect(shown().length).toBeGreaterThan(flagged.length)
  })
})

describe('Clear All', () => {
  it('goes back to how the list opened: search, status, sorting and checks', async () => {
    renderRoute('/users')
    const table = await screen.findByRole('table', { name: 'Users' })
    const rows = () => bodyRows(table).map((r) => r.textContent)
    const clear = () => screen.queryByRole('button', { name: 'Clear All' })
    const opened = rows()
    await userEvent.click(within(table).getAllByRole('checkbox')[0])
    await userEvent.click(within(table).getByRole('button', { name: 'Name' }))
    await userEvent.click(screen.getByRole('combobox', { name: 'Status' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Inactive' }))
    await userEvent.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText('No data found')).toBeInTheDocument()
    await userEvent.click(clear()!)
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveTextContent('Active')
    expect(rows()).toEqual(opened)
    expect(within(table).queryByRole('checkbox', { checked: true })).not.toBeInTheDocument()
    expect(clear()).not.toBeInTheDocument()
  })

  it.each([
    ['/orders', 'Account Rep'],
    ['/sales', 'Account Rep'],
    ['/resources', 'Title'],
    ['/users', 'Role'],
  ])('undoes sorting and unchecks rows on %s', async (path, column) => {
    renderRoute(path)
    const table = await screen.findByRole('table')
    const rows = () => bodyRows(table).map((r) => r.textContent)
    const clear = () => screen.queryByRole('button', { name: 'Clear All' })
    const opened = rows()
    expect(clear()).not.toBeInTheDocument()

    await userEvent.click(within(table).getAllByRole('checkbox')[0])
    expect(clear()).not.toBeInTheDocument()
    await userEvent.click(within(table).getByRole('button', { name: column }))
    expect(rows()).not.toEqual(opened)
    await userEvent.click(clear()!)
    expect(rows()).toEqual(opened)
    expect(within(table).queryByRole('checkbox', { checked: true })).not.toBeInTheDocument()
    expect(clear()).not.toBeInTheDocument()
  })
})

describe('Tables laid out like Accounts', () => {
  const headings = () => screen.getAllByRole('columnheader').map((h) => h.textContent)

  it.each([
    ['/sites', ['Site #', 'Name', 'Address', 'Account Rep', 'Type', 'Last Modified', 'Site Lead Status']],
    [
      '/proposals',
      // "Actions" is the Hide button's column, named for screen readers only.
      [
        'Proposal #',
        'Name',
        'Proposal Name',
        'Account Rep',
        'Order Status',
        'Last Modified',
        'Status',
        'Actions',
      ],
    ],
    [
      '/orders',
      ['Proposal #', 'Name', 'Account Rep', 'Agreement', 'Utility Packet', 'Accepted', 'Order Status'],
    ],
    [
      '/sales',
      ['Agreement #', 'Name', 'Account Rep', 'Net Commission', 'Paid', 'Pending', 'Commission Status'],
    ],
  ])('%s starts with the number and the name, and ends with the status', async (path, expected) => {
    renderRoute(path)
    const [table] = await screen.findAllByRole('table')
    expect(headings()).toEqual(expected)
    // The number is the row's one link, and opens the site, proposal or order.
    const row = within(bodyRows(table)[0])
    expect(row.getAllByRole('link')).toHaveLength(1)
    expect(row.getByRole('link')).toHaveAttribute(
      'href',
      expect.stringMatching(
        /^\/accounts\/C\d+\/((proposals\/|details\?site=)[\d-]+|orders\/[\d-]+(\/commission)?)$/,
      ),
    )
  })

  it('opens the Sales entries newest first, whatever the summary is sorted by', async () => {
    renderRoute('/sales')
    await userEvent.click(await screen.findByRole('tab', { name: /^Entries/ }))
    expect(screen.getByRole('columnheader', { name: 'Entry Date' })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
    expect(screen.getByRole('columnheader', { name: 'Agreement #' })).not.toHaveAttribute('aria-sort')
  })

  it('keeps the other proposal columns in Manage Columns', async () => {
    renderRoute('/proposals')
    await userEvent.click(await screen.findByRole('button', { name: 'Actions' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Manage Columns' }))
    for (const name of ['Type', 'Design Status', 'Agreement', 'Utility Packet'])
      expect((await screen.findAllByText(name)).length).toBeGreaterThan(0)
  })
})

describe('Users', () => {
  it('shows active users until another status is picked', async () => {
    renderRoute('/users')
    const table = await screen.findByRole('table', { name: 'Users' })
    expect(bodyRows(table)).toHaveLength(users.filter((u) => u.status === 'Active').length)
    await userEvent.click(screen.getByRole('combobox', { name: 'Status' }))
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'All',
      'Active',
      'Inactive',
      'Locked',
    ])
    await userEvent.keyboard('{Escape}')
    for (const status of ['Inactive', 'Locked', 'All']) {
      await userEvent.click(await screen.findByRole('combobox', { name: 'Status' }))
      await userEvent.click(await screen.findByRole('option', { name: status }))
      const shown = users.filter((u) => status === 'All' || u.status === status)
      expect(shown.length).toBeGreaterThan(0)
      expect(bodyRows(await screen.findByRole('table', { name: 'Users' }))).toHaveLength(
        Math.min(shown.length, 10),
      )
    }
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

  const { projects, bonusTiers } = salesReport
  const headings = (table: HTMLElement) =>
    within(table)
      .getAllByRole('columnheader')
      .map((h) => h.textContent)
  const cells = (row: HTMLElement) =>
    within(row)
      .getAllByRole('cell')
      .slice(1)
      .map((c) => c.textContent)
  const month = '2026-11'
  const inMonth = projects.filter((p) => p.approvedOn.startsWith(month))
  const openMonth = async () => {
    renderRoute('/reports')
    await userEvent.click(await screen.findByRole('button', { name: 'Annually' }))
    await userEvent.click(screen.getByRole('button', { name: 'November' }))
    return screen.getByRole('table', { name: 'Sales report details' })
  }

  it("shows the live portal's 14 columns and formats for a month", async () => {
    const table = await openMonth()
    expect(screen.getByLabelText('Month')).toHaveValue(month)
    expect(headings(table)).toEqual([
      'Project Details',
      'Site Company Name',
      'Energy Consultant',
      'Approved On',
      'kW',
      'Gross Sale',
      'Plan Type',
      'Markup',
      'COS',
      'Discount',
      'Back Charge',
      'Net Commission',
      'Paid',
      'Pending',
    ])
    const [project] = inMonth
    const row = within(table).getByRole('row', { name: new RegExp(project.proposalNumber) })
    expect(row).toHaveTextContent(project.name)
    expect(row).toHaveTextContent(project.address)
    expect(cells(row)[4]).toBe(project.kw.toFixed(2))
    expect(cells(row)[5]).toBe(formatDollars(project.grossSale))
    expect(cells(row)[5]).toMatch(/^\$[\d,]+$/)
  })

  it('adds up the projects that match the search', async () => {
    const table = await openMonth()
    const sum = (key: 'kw' | 'grossSale', rows = inMonth) => rows.reduce((t, r) => t + r[key], 0)
    const total = () => cells(within(table).getByRole('row', { name: /^Total/ }))
    expect(total()[4]).toBe(sum('kw').toFixed(2))
    expect(total()[5]).toBe(formatDollars(sum('grossSale')))

    fireEvent.change(await screen.findByRole('searchbox'), {
      target: { value: inMonth[0].proposalNumber },
    })
    expect(total()[5]).toBe(formatDollars(inMonth[0].grossSale))
  })

  it('prints every project, not just the page on screen', async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      ...projects[0],
      proposalNumber: `900-0001-01-${i + 10}`,
      approvedOn: '2026-12-08T12:00:00',
    }))
    server.use(http.get('/api/reports/sales', () => HttpResponse.json({ ...salesReport, projects: many })))
    renderRoute('/reports')
    const table = await screen.findByRole('table', { name: 'Sales report details' })
    const shown = () => within(table).getAllByRole('checkbox')
    expect(shown()).toHaveLength(10)
    act(() => void window.dispatchEvent(new Event('beforeprint')))
    expect(shown()).toHaveLength(12)
    act(() => void window.dispatchEvent(new Event('afterprint')))
    expect(shown()).toHaveLength(10)
  })

  it('shows one row for each month of a year', async () => {
    renderRoute('/reports')
    await userEvent.click(await screen.findByRole('button', { name: 'Annually' }))
    const table = screen.getByRole('table', { name: 'Report summary' })
    expect(headings(table)).toEqual([
      'Month',
      'kW',
      'Gross Sale',
      'Markup',
      'COS',
      'Discount',
      'Back Charge',
      'Net Commission',
      'Monthly Bonus',
      'Paid',
      'Pending',
    ])
    const year = projects.filter((p) => p.approvedOn.startsWith('2026'))
    const inYear = new Set(year.map((p) => p.approvedOn.slice(0, 7)))
    expect(inYear.size).toBe(12)
    // Plus the headings and the total.
    expect(within(table).getAllByRole('row')).toHaveLength(inYear.size + 2)
    const kw = inMonth.reduce((t, r) => t + r.kw, 0)
    const tier = bonusTiers.find((t) => kw > t.overKw)!
    expect(cells(within(table).getByRole('row', { name: /November/ }))[8]).toBe(
      formatDollars(kw * 1000 * tier.perWatt),
    )
    expect(cells(within(table).getByRole('row', { name: /^Total/ }))[2]).toBe(
      formatDollars(year.reduce((t, r) => t + r.grossSale, 0)),
    )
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
