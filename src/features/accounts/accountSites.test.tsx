import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AccountDetail } from '../../api/types'
import { accountDetail, accounts, dashboard, orders, proposals, sites } from '../../mocks/data/dealer'
import { accountLink, openSiteSwitch, pickSite, siteSwitch } from '../../test/accountMenu'
import { pickFilter } from '../../test/pickFilter'
import { renderRoute } from '../../test/renderRoute'
import { siteDetail, siteToOpen } from './accountSites'

const account = accounts.find((a) => a.siteCount === 3)!
const [first, second, third] = sites.filter((s) => s.accountNumber === account.accountNumber)
const base = `/accounts/${account.accountNumber}`
const street = (address: string) => address.split(',')[0]

const picker = siteSwitch
/** Switches to another of the account's sites, from the account menu. */
const pick = (site: { siteNumber: string }) => pickSite(new RegExp(site.siteNumber))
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
    expect(picker()).toHaveAccessibleName(expect.stringContaining(first.address))
    expect(picker()).toHaveAccessibleName(/needs you\. Switch or add sites$/)
    const options = await openSiteSwitch()
    expect(options.map((o) => o.textContent)).toEqual([
      `${first.address}${first.siteNumber}, ${first.siteStatus}Needs you`,
      `${second.address}${second.siteNumber}, ${second.siteStatus}`,
      `${third.address}${third.siteNumber}, ${third.siteStatus}`,
      'See All Sites (3)',
      'Add Site',
      'Delete Site',
    ])
    await userEvent.keyboard('{Escape}')
    expect(accountLink('Orders')).toHaveAccessibleName(/needs changes$/)
    await openTab('Proposals')
    expect(table('Proposals')).toHaveTextContent(`${first.siteNumber}-02`)
    expect(table('Proposals')).not.toHaveTextContent(second.siteNumber)
  })

  it("changes proposals, orders and the site's details", async () => {
    const router = await open(`${base}/details`)
    await pick(second)
    expect(router.state.location.search).toBe(`?site=${second.siteNumber}`)
    expect(picker()).toHaveAccessibleName(expect.stringContaining(second.address))
    expect(picker()).toHaveFocus()
    // The first site's order still needs changes, but only the site switch's menu says so.
    expect(picker()).not.toHaveAccessibleName(/other site/)
    expect(accountLink('Orders')).not.toHaveAccessibleName(/needs changes$/)
    expect(accountLink('Site List')).not.toHaveAccessibleName(/needs you/)
    expect(screen.queryByText(/other sites? needs? you/)).not.toBeInTheDocument()
    expect(screen.getByText(`Showing ${street(second.address)}`)).toBeInTheDocument()

    await openTab('Proposals')
    expect(table('Proposals')).toHaveTextContent(`${second.siteNumber}-01`)
    expect(table('Proposals')).not.toHaveTextContent(first.siteNumber)
    await openTab('Orders')
    expect(table('Orders')).toHaveTextContent(second.siteNumber)
    await pick(third)
    expect(table('Orders')).toHaveTextContent('No orders yet.')
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: /^Address/ })).toHaveValue(street(third.address)),
    )
  })

  it('leaves contacts and referrals alone, and says they cover every site', async () => {
    await open(`${base}/files?site=${first.siteNumber}`)
    for (const name of ['Contacts', 'Referrals']) {
      await openTab(name)
      const before = table(name).textContent
      expect(screen.getByRole('heading', { level: 2, name: `${name} All sites` })).toBeInTheDocument()
      await pick(second)
      expect(table(name).textContent).toBe(before)
      await pick(first)
    }
  })

  it("shows each site's own files, notes and activity, with no address in the headings", async () => {
    const whole = accountDetail(account.accountNumber)!
    await open(`${base}/files?site=${first.siteNumber}`)
    for (const name of ['Proposals', 'Design Requests', 'Orders', 'Files', 'Notes'])
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    const rows = (name: string) => within(table(name)).getAllByRole('row').length - 1
    const activity = (site: string) => Math.min(siteDetail(whole, site).activity.length, 10)
    await userEvent.click(accountLink('Activity Log'))
    await screen.findByRole('table', { name: 'Activity Log' })
    expect(rows('Activity Log')).toBe(activity(first.siteNumber))
    await pick(second)
    await userEvent.click(accountLink('Activity Log'))
    await screen.findByRole('table', { name: 'Activity Log' })
    expect(rows('Activity Log')).toBe(activity(second.siteNumber))
    expect(table('Activity Log')).not.toHaveTextContent(`Site ${first.siteNumber} status`)
  })

  it('opens another site at its Address, wherever the page was', async () => {
    const router = await open(`${base}/orders?site=${second.siteNumber}`)
    expect(picker()).toHaveAccessibleName(expect.stringContaining(second.address))
    await pick(first)
    expect(router.state.location.pathname + router.state.location.search).toBe(
      `${base}/details?site=${first.siteNumber}`,
    )
    expect(picker()).toHaveAccessibleName(expect.stringContaining(first.address))
    expect(table('Orders')).toHaveTextContent(first.siteNumber)
  })

  it('keeps the site on older addresses', async () => {
    const router = await open(`${base}/people?site=${third.siteNumber}`)
    await waitFor(() => expect(router.state.location.pathname).toBe(`${base}/contacts`))
    expect(picker()).toHaveAccessibleName(expect.stringContaining(third.address))
  })

  it('ignores a site the account does not have', async () => {
    await open(`${base}/details?site=999-0000-01`)
    expect(picker()).toHaveAccessibleName(expect.stringContaining(first.address))
  })

  it('shows the one site on an account with one, with a way to add another and no list', async () => {
    const single = accounts.find((a) => a.siteCount === 1)!
    const router = await open(`/accounts/${single.accountNumber}/details`)
    const site = sites.find((s) => s.accountNumber === single.accountNumber)!
    expect(picker()).toHaveAccessibleName(expect.stringContaining(site.address))
    expect(screen.queryByRole('link', { name: /^Site List/ })).not.toBeInTheDocument()
    expect(screen.queryByText(`Showing ${street(site.address)}`)).not.toBeInTheDocument()
    const options = await openSiteSwitch()
    expect(options.map((o) => o.textContent)).toEqual([
      `${site.address}${site.siteNumber}, ${site.siteStatus}`,
      'Add Site',
      'Delete Site',
    ])
    await userEvent.click(options[1])
    expect(await screen.findByRole('dialog', { name: 'Add New Site' })).toBeInTheDocument()
    // The List page is only for accounts with several sites.
    await userEvent.keyboard('{Escape}')
    await router.navigate(`/accounts/${single.accountNumber}/sites`)
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/accounts/${single.accountNumber}/details`),
    )
  })

  it('puts the sites opened last at the top of the switch', async () => {
    await open(`${base}/details?site=${third.siteNumber}`)
    await pick(second)
    await pick(first)
    const options = await openSiteSwitch()
    expect(options.slice(0, 3).map((o) => o.textContent?.split(',')[0])).toEqual(
      [first, second, third].map((s) => street(s.address)),
    )
    expect(options[0]).toHaveAttribute('aria-current', 'page')
  })
})

describe('The account menu on an account with several sites', () => {
  it('splits into Site and Account, with Activity Log, Site List and a line first', async () => {
    await open(`${base}/details`)
    const menu = screen.getByRole('navigation', { name: 'Account' })
    const names = (group: string) =>
      within(within(menu).getByRole('group', { name: group }))
        .getAllByRole('link')
        .map((l) => l.getAttribute('aria-label'))
    expect(names('Site')[0]).toBe('Activity Log')
    expect(names('Site')[1]).toBe('Site List (3)')
    expect(names('Site')[2]).toMatch(/^Address/)
    expect(names('Site')).toEqual(expect.arrayContaining([expect.stringMatching(/^Proposals \(/)]))
    expect(names('Site').some((n) => /^(Details|Chats)/.test(n ?? ''))).toBe(false)
    expect(names('Account').map((n) => n?.split(' ')[0])).toEqual(['Contacts', 'Referrals'])
  })

  it('lists every site from List and See All Sites, each opening on its Details', async () => {
    const router = await open(`${base}/details`)
    await openSiteSwitch()
    await userEvent.click(screen.getByRole('menuitem', { name: 'See All Sites (3)' }))
    const list = await screen.findByRole('table', { name: 'Sites' })
    expect(accountLink('Site List')).toHaveAttribute('aria-current', 'page')
    expect(within(list).getAllByRole('row')).toHaveLength(4)
    expect(within(list).getByText('Needs you')).toBeInTheDocument()
    await userEvent.click(within(list).getByRole('link', { name: second.address }))
    expect(router.state.location.pathname + router.state.location.search).toBe(
      `${base}/details?site=${second.siteNumber}`,
    )
  })

  it('lays the list out like Accounts: heading and tools over the table, which filters', async () => {
    await open(`${base}/sites`)
    const list = await screen.findByRole('table', { name: 'Sites' })
    // The heading, search and Add Site sit outside the table's card.
    const heading = screen.getByRole('heading', { level: 2, name: 'Site List' })
    expect(list.closest('.MuiCard-root')).not.toContainElement(heading)
    const search = screen.getByRole('searchbox', { name: /Search/ })
    expect(list.closest('.MuiCard-root')).not.toContainElement(search)
    // One in the account's card, one at the end of the tools.
    expect(screen.getAllByRole('button', { name: 'Add Site' })).toHaveLength(2)
    expect(within(list).getByRole('columnheader', { name: /Site Lead Status/ })).toBeInTheDocument()
    await pickFilter('Needs you')
    expect(within(list).getAllByRole('row')).toHaveLength(2)
    expect(within(list).getByRole('link', { name: first.address })).toBeInTheDocument()
  })

  it("puts the site page's headings over the cards, and each table's tools in its card", async () => {
    await open(`${base}/details`)
    const address = await screen.findByRole('region', { name: /^Address/ })
    // The heading, then the card with the fields.
    const fields = address.lastElementChild!
    expect(fields).toContainElement(within(address).getByRole('textbox', { name: /^Address/ }))
    expect(fields).not.toContainElement(within(address).getByRole('heading', { level: 2, name: /^Address/ }))
    const files = document.getElementById('account-files')!
    const table = within(files).getByRole('table', { name: 'Files' })
    const card = table.closest('.MuiCard-root')!
    expect(card).not.toContainElement(within(files).getByRole('heading', { level: 2, name: /^Files/ }))
    // The search and the buttons share the card with the rows.
    expect(card).toContainElement(within(files).getByRole('searchbox'))
    expect(card).toContainElement(within(files).getByRole('button', { name: 'Add File' }))
  })

  it('opens Add Site from the switch, on the page it was on', async () => {
    const router = await open(`${base}/sites`)
    const options = await openSiteSwitch()
    await userEvent.click(options.at(-2)!)
    expect(await screen.findByRole('dialog', { name: 'Add New Site' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`${base}/sites`)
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
