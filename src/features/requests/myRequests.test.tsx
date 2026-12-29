import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '../../test/renderRoute'

/** Rows in a table, not counting the header row. */
const bodyRows = (table: HTMLElement) => within(table).getAllByRole('row').slice(1)

describe("a dealer's Requests", () => {
  it('sits under Proposals in the menu and lists every request, newest first', async () => {
    renderRoute('/requests')
    const table = await screen.findByRole('table', { name: 'Design Requests' })
    expect(screen.getByRole('heading', { level: 1, name: 'Design Requests' })).toBeInTheDocument()
    const menu = within(screen.getByRole('navigation', { name: 'Main' }))
    const links = menu.getAllByRole('link').map((l) => l.getAttribute('aria-label') ?? l.textContent)
    expect(links.indexOf('Design Requests')).toBe(links.indexOf('Proposals') + 1)
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((h) => h.textContent)
    for (const name of ['Request #', 'Customer', 'Site #', 'Address', 'Submitted', 'Completed', 'Status'])
      expect(headers.some((h) => h?.startsWith(name))).toBe(true)
    const rows = bodyRows(table)
    expect(rows.length).toBeGreaterThan(1)
    for (const row of rows)
      expect(within(row).getByText(/^(New|In Progress|Completed|Canceled)$/)).toBeInTheDocument()
  })

  it('narrows the list by status from Filter', async () => {
    renderRoute('/requests')
    const table = await screen.findByRole('table', { name: 'Design Requests' })
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }))
    const box = await screen.findByRole('dialog', { name: 'Filter design requests' })
    await userEvent.click(within(box).getByRole('button', { name: /^Completed/ }))
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Filter, 1 in use' })).toBeInTheDocument()
    for (const row of bodyRows(table)) expect(row).toHaveTextContent('Completed')
  })

  it('opens a request in a panel from the side, with a way to its site', async () => {
    const { router } = renderRoute('/requests')
    const table = await screen.findByRole('table', { name: 'Design Requests' })
    const [first] = bodyRows(table)
    const number = within(first).getAllByRole('link')[0].textContent!
    await userEvent.click(within(first).getAllByRole('cell')[3])

    const panel = await screen.findByRole('dialog', { name: 'Design Request' })
    expect(router.state.location.search).toBe(`?request=${number}`)
    const inside = within(panel)
    expect(await inside.findByRole('heading', { name: 'Request Form' })).toBeInTheDocument()
    expect(inside.queryByRole('heading', { name: 'Dealer Information' })).not.toBeInTheDocument()
    expect(inside.getByRole('link', { name: 'Open Site' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/accounts\/C\d+\/details\?site=/),
    )
    await userEvent.click(inside.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(router.state.location.search).toBe('')
  })
})
