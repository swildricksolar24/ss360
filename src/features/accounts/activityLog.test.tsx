import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AccountDetail } from '../../api/types'
import { accounts, sites } from '../../mocks/data/dealer'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'

const several = accounts.find((a) => a.siteCount === 3)!
const [site] = sites.filter((s) => s.accountNumber === several.accountNumber)
const post = (path: string, body: unknown) =>
  fetch(`/api/${path}`, { method: 'POST', body: JSON.stringify(body) })

/** Gives the site more activity than the account page shows. */
async function busySite() {
  for (const status of ['Contacted', 'Appointment Set', 'Contacted', 'Appointment Set', 'Contacted', 'Lost'])
    await post('sites/status', { siteNumbers: [site.siteNumber], status, notes: '' })
  const detail = (await (await fetch(`/api/accounts/${several.accountNumber}`)).json()) as AccountDetail
  return detail.activity.filter((a) => (a.siteNumber ?? site.siteNumber) === site.siteNumber).length
}

const dataRows = (table: HTMLElement) => within(table).getAllByRole('row').slice(1)

describe('the Activity Log', () => {
  it('is a page of its own, first in the account menu, with nothing to pick', async () => {
    const all = await busySite()
    expect(all).toBeGreaterThan(5)
    const { router } = renderRoute(`/accounts/${several.accountNumber}/details?site=${site.siteNumber}`)
    await screen.findByRole('heading', { level: 1, name: several.name })
    expect(screen.queryByRole('table', { name: 'Activity Log' })).not.toBeInTheDocument()

    await userEvent.click(accountLink('Activity Log'))
    expect(router.state.location.pathname + router.state.location.search).toBe(
      `/accounts/${several.accountNumber}/activity?site=${site.siteNumber}`,
    )
    expect(accountLink('Activity Log')).toHaveAttribute('aria-current', 'page')
    expect(await screen.findByRole('heading', { name: 'Activity Log' })).toBeInTheDocument()
    const full = screen.getByRole('table', { name: 'Activity Log' })
    expect(within(full).queryByRole('checkbox')).not.toBeInTheDocument()
    expect(dataRows(full).length).toBe(Math.min(all, 10))
  })

  it('takes older links to the page', async () => {
    const { router } = renderRoute(`/accounts/${several.accountNumber}/activity-log`)
    await screen.findByRole('table', { name: 'Activity Log' })
    expect(router.state.location.pathname).toBe(`/accounts/${several.accountNumber}/activity`)
  })
})
