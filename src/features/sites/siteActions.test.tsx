import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AccountDetail, Site } from '../../api/types'
import { proposals, sites } from '../../mocks/data/dealer'
import { server } from '../../mocks/node'
import { holdDown, letGoEarly } from '../../test/hold'
import { renderRoute } from '../../test/renderRoute'

const get = async <T,>(path: string) => (await (await fetch(`/api/${path}`)).json()) as T
const post = (path: string, body: unknown) =>
  fetch(`/api/${path}`, { method: 'POST', body: JSON.stringify(body) })

/** A site with an order or an accepted proposal stays, as on the account page. */
const held = (s: Site) =>
  proposals.some((p) => p.siteNumber === s.siteNumber && (p.orderStatus || p.status === 'Accepted'))
const free = sites.filter((s) => !held(s))
const kept = sites.filter(held)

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

  it('delete the ticked sites with everything on them, once Delete is held down', async () => {
    // With proposals, so there's something to go with them.
    const [one, two] = free.filter((s) => proposals.some((p) => p.siteNumber === s.siteNumber))
    const gone = proposals.filter((p) => [one, two].some((s) => s.siteNumber === p.siteNumber))
    await open(one, two)
    await choose('Delete')
    const window = await dialog('Delete 2 sites?')
    expect(
      window.getByText(new RegExp(`also deletes ${gone.length} proposals? and all other data`)),
    ).toBeInTheDocument()
    expect(window.getByText("This can't be undone.")).toBeInTheDocument()
    const remove = window.getByRole('button', { name: 'Delete 2 sites' })
    expect(remove).toHaveAccessibleDescription(/press and hold Delete 2 sites until the bar fills/)
    await letGoEarly(remove)
    expect(await listed()).toHaveLength(sites.length)
    await holdDown(remove)
    expect(await screen.findByText('2 sites deleted.')).toBeInTheDocument()
    await barGone()

    expect(await listed()).toHaveLength(sites.length - 2)
    const [{ proposalNumber }] = gone
    expect((await fetch(`/api/proposals/${proposalNumber}`)).status).toBe(404)
    // Nothing left anywhere links to them.
    for (const path of ['proposals', 'dashboard', `accounts/${one.accountNumber}`]) {
      const { activity: _, ...rest } = await get<{ activity?: unknown }>(path)
      for (const p of gone) expect(JSON.stringify(rest), path).not.toContain(`"${p.proposalNumber}"`)
    }
  })

  it('keep sites with an order or an accepted proposal, and delete only the rest', async () => {
    await open(kept[0], free[0])
    await choose('Delete')
    const window = await dialog(`Delete Site ${free[0].siteNumber}?`)
    expect(window.getByText(/1 ticked site stays/)).toBeInTheDocument()
    expect(window.getByRole('list', { name: 'Sites that stay' })).toHaveTextContent(kept[0].name)
    await holdDown(window.getByRole('button', { name: 'Delete Site' }))
    expect(await screen.findByText(`Site ${free[0].siteNumber} deleted.`)).toBeInTheDocument()
    const left = (await listed()).map((s) => s.siteNumber)
    expect(left).toContain(kept[0].siteNumber)
    expect(left).not.toContain(free[0].siteNumber)
  })

  it('offer to mark them Lost when every ticked site has to stay', async () => {
    await open(kept[0], kept[1])
    await choose('Delete')
    const window = await dialog("These Sites Can't Be Deleted")
    expect(window.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument()
    await userEvent.click(window.getByRole('button', { name: 'Mark as Lost' }))
    expect(await screen.findByText('2 sites are now Lost.')).toBeInTheDocument()
    expect(await statusOf(kept[0])).toBe('Lost')
    expect(await listed()).toHaveLength(sites.length)
  })

  it('refuse, on the server too, to delete a site with an order or an accepted proposal', async () => {
    const response = await post('sites/delete', { siteNumbers: [kept[0].siteNumber] })
    expect(response.status).toBe(409)
    expect(await listed()).toHaveLength(sites.length)
  })

  it("never give a deleted site's number to a new one", async () => {
    const [{ siteNumber, accountNumber }] = free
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
    await open(free[0])
    await choose('Delete')
    const window = await dialog(`Delete Site ${free[0].siteNumber}?`)
    await holdDown(window.getByRole('button', { name: 'Delete Site' }))
    expect(await window.findByText(/Couldn't delete the site/)).toBeInTheDocument()
    expect(window.getByRole('button', { name: 'Try Again' })).toBeInTheDocument()
  })
})
