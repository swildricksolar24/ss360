import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AccountDetail } from '../../api/types'
import { accountDetail, accounts, dashboard, orders, proposals, sites } from '../../mocks/data/dealer'
import { renderRoute } from '../../test/renderRoute'
import { siteToOpen } from './accountSites'

const account = accounts.find((a) => a.siteCount === 3)!
const [first, second, third] = sites.filter((s) => s.accountNumber === account.accountNumber)
const base = `/accounts/${account.accountNumber}`
const street = (address: string) => address.split(',')[0]

const picker = () => screen.getByRole('list', { name: 'Sites' })
const box = (site: { siteNumber: string }) =>
  within(picker()).getByRole('link', { name: new RegExp(site.siteNumber) })
const rows = (name: string) => screen.getByRole('list', { name })

async function open(path: string) {
  const { router } = renderRoute(path)
  await screen.findByRole('heading', { level: 1 })
  return router
}

describe('Switching sites', () => {
  it('opens on the site whose order needs changes, and shows only that site', async () => {
    await open(`${base}/overview`)
    expect(within(picker()).getAllByRole('link')).toHaveLength(3)
    expect(box(first)).toHaveAttribute('aria-current', 'true')
    expect(box(first)).toHaveTextContent('Needs you')
    expect(box(second)).not.toHaveTextContent('Needs you')
    expect(screen.getByRole('heading', { level: 3, name: 'The order needs changes' })).toBeInTheDocument()
    expect(rows('Proposals')).toHaveTextContent(`${first.siteNumber}-02`)
    expect(rows('Proposals')).not.toHaveTextContent(second.siteNumber)
  })

  it('changes proposals, orders and the next step, and leaves the rest of the account alone', async () => {
    const router = await open(`${base}/overview`)
    const shared = ['Notes', 'Files', 'Activity', 'Contacts', 'Referrals']
    const before = shared.map((name) => rows(name).textContent)

    await userEvent.click(box(second))
    expect(router.state.location.search).toBe(`?site=${second.siteNumber}`)
    expect(box(second)).toHaveAttribute('aria-current', 'true')
    expect(box(first)).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('heading', { level: 3, name: 'Send the documents' })).toBeInTheDocument()
    expect(rows('Proposals')).toHaveTextContent(`${second.siteNumber}-01`)
    expect(rows('Proposals')).not.toHaveTextContent(first.siteNumber)
    expect(rows('Orders')).toHaveTextContent(second.siteNumber)
    expect(screen.getByRole('status')).toHaveTextContent(`Showing ${street(second.address)}`)
    expect(shared.map((name) => rows(name).textContent)).toEqual(before)

    await userEvent.click(box(third))
    expect(screen.getByText('This site has no proposals yet.')).toBeInTheDocument()
    expect(rows('Orders')).toHaveTextContent('No orders yet.')
  })

  it('keeps the section when switching, and the site when changing section', async () => {
    const router = await open(`${base}/orders?site=${second.siteNumber}`)
    expect(box(second)).toHaveAttribute('aria-current', 'true')
    await userEvent.click(box(first))
    expect(router.state.location.pathname).toBe(`${base}/orders`)
    const menu = screen.getByRole('navigation', { name: 'Account sections' })
    await userEvent.click(within(menu).getByRole('link', { name: /^Activity/ }))
    expect(router.state.location.pathname + router.state.location.search).toBe(
      `${base}/activity?site=${first.siteNumber}`,
    )
  })

  it('keeps the site on old tab addresses', async () => {
    const router = await open(`${base}/referrals?site=${third.siteNumber}`)
    await waitFor(() => expect(router.state.location.pathname).toBe(`${base}/people`))
    expect(box(third)).toHaveAttribute('aria-current', 'true')
  })

  it('ignores a site the account does not have', async () => {
    await open(`${base}/overview?site=999-0000-01`)
    expect(box(first)).toHaveAttribute('aria-current', 'true')
  })

  it('has nothing to switch on an account with one site', async () => {
    const single = accounts.find((a) => a.siteCount === 1)!
    await open(`/accounts/${single.accountNumber}/overview`)
    expect(screen.queryByRole('list', { name: 'Sites' })).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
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
