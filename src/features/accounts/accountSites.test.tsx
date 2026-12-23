import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AccountDetail } from '../../api/types'
import { accountDetail, accounts, dashboard, orders, proposals, sites } from '../../mocks/data/dealer'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { siteToOpen } from './accountSites'

const account = accounts.find((a) => a.siteCount === 3)!
const [first, second, third] = sites.filter((s) => s.accountNumber === account.accountNumber)
const base = `/accounts/${account.accountNumber}`
const street = (address: string) => address.split(',')[0]

const picker = () => screen.getByRole('combobox', { name: /^Property address/ })
/** Switches to another of the account's sites. */
async function pick(site: { siteNumber: string }) {
  await userEvent.click(picker())
  await userEvent.click(await screen.findByRole('option', { name: new RegExp(site.siteNumber) }))
}
const openTab = (name: string) => userEvent.click(accountLink(name))
const table = (name: string) => screen.getByRole('table', { name })

async function open(path: string) {
  const { router } = renderRoute(path)
  await screen.findByRole('heading', { level: 1 })
  return router
}

describe('Switching sites', () => {
  it('opens on the site whose order needs changes, and shows only that site', async () => {
    await open(`${base}/details`)
    expect(picker()).toHaveTextContent(first.address)
    expect(picker()).toHaveTextContent('Needs you')
    await userEvent.click(picker())
    const options = screen.getAllByRole('option')
    expect(options.map((o) => o.textContent)).toEqual([
      `${first.address}${first.siteNumber}, ${first.siteStatus}Needs you`,
      `${second.address}${second.siteNumber}, ${second.siteStatus}`,
      `${third.address}${third.siteNumber}, ${third.siteStatus}`,
    ])
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('heading', { level: 3, name: 'The order needs changes' })).toBeInTheDocument()
    await openTab('Proposals')
    expect(table('Proposals')).toHaveTextContent(`${first.siteNumber}-02`)
    expect(table('Proposals')).not.toHaveTextContent(second.siteNumber)
  })

  it('changes proposals, orders and the next step', async () => {
    const router = await open(`${base}/details`)
    await pick(second)
    expect(router.state.location.search).toBe(`?site=${second.siteNumber}`)
    expect(picker()).toHaveTextContent(second.address)
    expect(picker()).toHaveFocus()
    // The first site isn't on screen now, but its order still needs changes.
    expect(screen.getByText('1 other site needs you')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Send the documents' })).toBeInTheDocument()
    expect(screen.getByText(`Showing ${street(second.address)}`)).toBeInTheDocument()

    await openTab('Proposals')
    expect(table('Proposals')).toHaveTextContent(`${second.siteNumber}-01`)
    expect(table('Proposals')).not.toHaveTextContent(first.siteNumber)
    await openTab('Orders')
    expect(table('Orders')).toHaveTextContent(second.siteNumber)
    await pick(third)
    expect(table('Orders')).toHaveTextContent('No orders yet.')
    await openTab('Details')
    expect(screen.getByText('This site has no proposals yet.')).toBeInTheDocument()
  })

  it('leaves the rest of the account alone, and says it covers every site', async () => {
    await open(`${base}/files?site=${first.siteNumber}`)
    for (const name of ['Files', 'Notes', 'Activity Log', 'Contacts', 'Referrals']) {
      await openTab(name)
      const before = table(name).textContent
      expect(screen.getByRole('heading', { level: 2, name: `${name} All sites` })).toBeInTheDocument()
      await pick(second)
      expect(table(name).textContent).toBe(before)
      await pick(first)
    }
  })

  it('keeps the tab when switching, and the site when changing tab', async () => {
    const router = await open(`${base}/orders?site=${second.siteNumber}`)
    expect(picker()).toHaveTextContent(second.address)
    // The first site has one submitted order, so its Orders tab opens on it.
    await pick(first)
    expect(router.state.location.pathname).toBe(`${base}/orders/${first.siteNumber}-02/commission`)
    expect(picker()).toHaveTextContent(first.address)
    await openTab('Activity Log')
    expect(router.state.location.pathname + router.state.location.search).toBe(
      `${base}/activity?site=${first.siteNumber}`,
    )
  })

  it('keeps the site on older addresses', async () => {
    const router = await open(`${base}/people?site=${third.siteNumber}`)
    await waitFor(() => expect(router.state.location.pathname).toBe(`${base}/contacts`))
    expect(picker()).toHaveTextContent(third.address)
  })

  it('ignores a site the account does not have', async () => {
    await open(`${base}/details?site=999-0000-01`)
    expect(picker()).toHaveTextContent(first.address)
  })

  it('has nothing to switch on an account with one site', async () => {
    const single = accounts.find((a) => a.siteCount === 1)!
    await open(`/accounts/${single.accountNumber}/details`)
    expect(screen.queryByRole('combobox', { name: /^Property address/ })).not.toBeInTheDocument()
    const site = sites.find((s) => s.accountNumber === single.accountNumber)!
    expect(within(screen.getByRole('main')).getByText(site.address)).toBeInTheDocument()
    expect(screen.queryByText(/^Showing /)).not.toBeInTheDocument()
  })
})

describe('siteToOpen', () => {
  const detail = accountDetail(account.accountNumber)!
  const without = (change: Partial<AccountDetail>): AccountDetail => ({ ...detail, ...change })

  it('falls back to other work waiting on the dealer, skipping lost sites', () => {
    const calm = without({
      orders: detail.orders.map((o) =>
        o.siteNumber === first.siteNumber ? { ...o, orderStatus: 'Approved' as const } : o,
      ),
    })
    expect(siteToOpen(calm)).toBe(second.siteNumber)
    const lost = { ...calm, sites: calm.sites.map((s) => ({ ...s, siteStatus: 'Lost' as const })) }
    expect(siteToOpen(lost)).toBe(first.siteNumber)
  })

  it('copes with an account that has no sites', () => {
    expect(siteToOpen(without({ sites: [], proposals: [], orders: [] }))).toBe('')
  })
})

describe('Links to a site', () => {
  it.each([
    ['/sites', 'Search sites', first.siteNumber, `${base}/details?site=${first.siteNumber}`],
    [
      '/proposals',
      'Search proposals',
      `${second.siteNumber}-01`,
      `${base}/proposals/${second.siteNumber}-01`,
    ],
  ])('%s opens the right one', async (path, search, number, href) => {
    renderRoute(path)
    const input = await screen.findByRole('searchbox', { name: search })
    await userEvent.click(input)
    await userEvent.paste(number)
    expect(screen.getByRole('link', { name: number })).toHaveAttribute('href', href)
  })

  it('carries the site on orders and dashboard rows', () => {
    for (const row of [...orders, ...dashboard.rows])
      expect(proposals.find((p) => p.proposalNumber === row.proposalNumber)?.siteNumber).toBe(row.siteNumber)
  })
})
