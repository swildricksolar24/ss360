import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AccountDetail, Site } from '../../api/types'
import { proposals, sites } from '../../mocks/data/dealer'
import { every } from '../../mocks/data/everyDealer'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'

const get = async <T,>(path: string) => (await (await fetch(`/api/${path}`)).json()) as T
const post = (path: string, body: unknown) =>
  fetch(`/api/${path}`, { method: 'POST', body: JSON.stringify(body) })

const dialog = async (name: string | RegExp) => within(await screen.findByRole('dialog', { name }))
const listed = () => get<Site[]>('sites')
const statusOf = async (site: Site) =>
  (await listed()).find((s) => s.siteNumber === site.siteNumber)?.siteStatus

/** Ticks those sites, searching for each. Searching doesn't untick the others. */
async function open(...ticked: Site[]) {
  renderRoute('/sites')
  const search = await screen.findByRole('searchbox')
  for (const { siteNumber } of ticked) {
    await userEvent.clear(search)
    await userEvent.type(search, siteNumber)
    await userEvent.click(await screen.findByRole('checkbox', { name: `Select ${siteNumber}` }))
  }
}
/** From the bar over the ticked rows. */
const choose = (action: string) => userEvent.click(screen.getByRole('button', { name: action }))
const barGone = () => waitFor(() => expect(screen.queryByText(/ selected$/)).not.toBeInTheDocument())

describe("the Sites list's actions", () => {
  it('are off in "Actions" until a site is ticked, then show over the list too', async () => {
    await open()
    for (const name of ['Update Site Status', 'Delete'])
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }))
    expect(await screen.findByText('Check one or more sites first')).toBeInTheDocument()
    for (const name of ['Update Site Status', 'Delete'])
      expect(screen.getByRole('menuitem', { name })).toHaveAttribute('aria-disabled', 'true')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    await userEvent.click(screen.getAllByRole('checkbox', { name: /^Select (?!all)/ })[0])
    for (const name of ['Update Site Status', 'Delete'])
      expect(screen.getByRole('button', { name })).toBeEnabled()
  })

  it("update several sites' status, with notes", async () => {
    const one = sites.find((s) => s.siteStatus === 'Sold')!
    const two = sites.find((s) => s.siteStatus !== 'Sold' && s.siteStatus !== 'Lost')!
    await open(one, two)
    await choose('Update Site Status')
    const window = await dialog('Update Site Status')
    expect(within(window.getByRole('list', { name: 'Sites' })).getAllByRole('listitem')).toHaveLength(2)

    // Their statuses differ, so one has to be picked.
    await userEvent.click(window.getByRole('button', { name: 'Update' }))
    expect(window.getByText('Pick a status')).toBeInTheDocument()
    await userEvent.click(window.getByRole('combobox', { name: /Site Status/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Lost' }))
    await userEvent.type(window.getByRole('textbox', { name: /^Notes/ }), 'Moved away')
    await userEvent.click(window.getByRole('button', { name: 'Update' }))

    expect(await screen.findByText('2 sites are now Lost.')).toBeInTheDocument()
    expect(await statusOf(one)).toBe('Lost')
    expect(await statusOf(two)).toBe('Lost')
    const account = await get<AccountDetail>(`accounts/${one.accountNumber}`)
    expect(account.activity.map((a) => a.activity)).toContain(
      `Site ${one.siteNumber} status changed to Lost. Notes: Moved away`,
    )
    // The ticks are gone, so the next action doesn't change them again.
    await barGone()
  })

  it('delete the ticked sites with everything on them, on every page', async () => {
    // Sold, and with commissions, so they're on every page.
    const [one, two] = sites.filter((s) =>
      every.commissions.some((c) => c.proposalNumber.startsWith(s.siteNumber)),
    )
    const gone = proposals.filter((p) => [one, two].some((s) => s.siteNumber === p.siteNumber))
    const orders = gone.filter((p) => p.orderStatus).length
    await open(one, two)
    await choose('Delete')
    const window = await dialog('Delete 2 sites?')
    expect(
      await window.findByText(
        new RegExp(`also deletes ${gone.length} proposals, ${orders} orders and all other data`),
      ),
    ).toBeInTheDocument()
    await userEvent.click(window.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('2 sites deleted.')).toBeInTheDocument()
    await barGone()

    expect(await listed()).toHaveLength(sites.length - 2)
    const [{ proposalNumber }] = gone
    expect((await fetch(`/api/proposals/${proposalNumber}`)).status).toBe(404)
    // Nothing left anywhere links to them.
    for (const path of [
      'proposals',
      'orders',
      'sales',
      'reports/sales',
      'dashboard',
      `accounts/${one.accountNumber}`,
    ]) {
      const { activity: _, ...rest } = await get<{ activity?: unknown }>(path)
      for (const p of gone) expect(JSON.stringify(rest), path).not.toContain(`"${p.proposalNumber}"`)
    }
  })

  it("never give a deleted site's number to a new one", async () => {
    const [{ siteNumber, accountNumber }] = sites
    await post('sites/delete', { siteNumbers: [siteNumber] })
    const added = await post(`accounts/${accountNumber}/sites`, {
      type: 'Residential',
      address: '1 Example St',
      city: 'Mesa',
      state: 'Arizona',
      zip: '85201',
      usagePeriod: 'Annual',
    })
    const site = (await added.json()) as Site
    expect(sites.map((s) => s.siteNumber)).not.toContain(site.siteNumber)
    expect(await statusOf(site)).toBe('New Lead')
  })

  it('keep the window open when deleting fails', async () => {
    server.use(http.post('/api/sites/delete', () => new HttpResponse(null, { status: 500 })))
    await open(sites[0])
    await choose('Delete')
    const window = await dialog('Delete this site?')
    await userEvent.click(window.getByRole('button', { name: 'Delete' }))
    expect(await window.findByText(/Couldn't delete the site/)).toBeInTheDocument()
    expect(window.getByRole('button', { name: 'Try Again' })).toBeInTheDocument()
  })
})
