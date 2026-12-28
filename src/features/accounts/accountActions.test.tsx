import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadCsv } from '../../lib/csv'
import { accounts } from '../../mocks/data/dealer'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'

// jsdom can't download files, so the tests read what would have been saved.
vi.mock('../../lib/csv', async (original) => ({
  ...(await original<typeof import('../../lib/csv')>()),
  downloadCsv: vi.fn(),
}))
beforeEach(() => vi.mocked(downloadCsv).mockClear())

const active = accounts.filter((a) => a.status === 'Active')
const inactive = accounts.filter((a) => a.status === 'Inactive')

const search = () => screen.getByRole('searchbox', { name: 'Search accounts' })
const actionsButton = () => screen.getByRole('button', { name: 'Actions' })
const selectAll = () => screen.getByRole('checkbox', { name: 'Select all accounts' })
/** What can be done to the checked rows: buttons in the bar over them. */
const barButton = (name: string) => screen.getByRole('button', { name })
const rowOf = (accountNumber: string) =>
  within(screen.getByRole('table', { name: 'Accounts' }))
    .getByRole('link', { name: accountNumber })
    .closest('tr')!

async function find(text: string) {
  await userEvent.clear(search())
  await userEvent.click(search())
  await userEvent.paste(text)
}

/** Opens Accounts and checks these accounts, finding each with the search box. */
async function openWithChecked(...accountNumbers: string[]) {
  renderRoute('/accounts')
  await screen.findByRole('table', { name: 'Accounts' })
  for (const n of accountNumbers) {
    await find(n)
    await userEvent.click(screen.getByRole('checkbox', { name: `Select ${n}` }))
  }
  await userEvent.clear(search())
}

/** An action from the bar over the checked rows; Download all (Download, nothing checked) and Manage Columns from Actions. */
async function choose(action: string) {
  if (['Download all', 'Manage Columns'].includes(action)) {
    action = action === 'Download all' ? 'Download' : action
    await userEvent.click(actionsButton())
    await userEvent.click(await screen.findByRole('menuitem', { name: action }))
  } else await userEvent.click(barButton(action))
}

/** Picks a chip in the Filter box, e.g. Status: Inactive, and closes it. */
async function pickFilter(chip: RegExp) {
  await userEvent.click(screen.getByRole('button', { name: /^Filter/ }))
  await userEvent.click(
    within(await screen.findByRole('dialog', { name: 'Filter accounts' })).getByRole('button', {
      name: chip,
    }),
  )
  await userEvent.keyboard('{Escape}')
}

describe('the bar over checked rows', () => {
  it('shows once a row is checked, and Actions lists the same actions', async () => {
    await openWithChecked()
    expect(screen.queryByRole('button', { name: 'Transfer' })).not.toBeInTheDocument()
    await userEvent.click(actionsButton())
    const items = within(await screen.findByRole('menu')).getAllByRole('menuitem')
    expect(items.map((i) => i.textContent)).toEqual([
      'Activate',
      'Deactivate',
      'Transfer',
      'Download',
      'Manage Columns',
    ])
    // With nothing checked, only Download (every row shown) and Manage Columns can be used.
    for (const item of items.slice(0, 3)) expect(item).toHaveAttribute('aria-disabled', 'true')
    for (const item of items.slice(3)) expect(item).not.toHaveAttribute('aria-disabled')
  })

  it('runs an action from the Actions menu as from the bar', async () => {
    await openWithChecked(active[0].accountNumber)
    await userEvent.click(actionsButton())
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Deactivate' }))
    expect(await screen.findByRole('dialog', { name: 'Deactivate 1 account?' })).toBeInTheDocument()
  })

  it('turns off Deactivate when every checked account is already inactive', async () => {
    await openWithChecked(inactive[0].accountNumber)
    expect(screen.getByText('1 selected')).toBeInTheDocument()
    expect(barButton('Deactivate')).toBeDisabled()
    expect(barButton('Activate')).toBeEnabled()
  })
})

describe('Activate and Deactivate', () => {
  it('deactivates the active ones, sends the notes, and says so', async () => {
    let sent: unknown
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/accounts/status')) sent = await request.clone().json()
    })
    await openWithChecked(active[0].accountNumber, active[1].accountNumber, inactive[0].accountNumber)
    await choose('Deactivate')

    const dialog = await screen.findByRole('dialog', { name: 'Deactivate 2 accounts?' })
    const names = within(dialog).getByRole('list', { name: 'Accounts' })
    expect(within(names).getAllByRole('listitem')).toHaveLength(2)
    expect(within(dialog).getByText(/1 account you checked is already inactive/)).toBeInTheDocument()
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Notes/ }), 'Moved away')
    expect(within(dialog).getByText('10 of 250 characters')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Deactivate' }))

    expect(await screen.findByText('2 accounts deactivated')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(sent).toEqual({
      accountNumbers: [active[0].accountNumber, active[1].accountNumber],
      status: 'Inactive',
      notes: 'Moved away',
    })
    // The bar leaves with the checks, so focus comes back to "select all".
    expect(screen.queryByText(/ selected$/)).not.toBeInTheDocument()
    await waitFor(() => expect(selectAll()).toHaveFocus())
    await find(active[0].accountNumber)
    expect(within(rowOf(active[0].accountNumber)).getByText('Inactive')).toBeInTheDocument()
    server.events.removeAllListeners()
  })

  it('activates an account that a filter is hiding', async () => {
    await openWithChecked(inactive[0].accountNumber)
    await pickFilter(/^Active \d+$/)
    await choose('Activate')
    const dialog = await screen.findByRole('dialog', { name: 'Activate 1 account?' })
    expect(within(dialog).getByText(inactive[0].name)).toBeInTheDocument()
    expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Activate' }))
    expect(await screen.findByText('1 account activated')).toBeInTheDocument()
  })

  it('keeps the notes when saving fails, and can try again', async () => {
    server.use(
      http.post('/api/accounts/status', () => new HttpResponse(null, { status: 500 }), { once: true }),
    )
    await openWithChecked(active[0].accountNumber)
    await choose('Deactivate')
    const dialog = await screen.findByRole('dialog', { name: 'Deactivate 1 account?' })
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Notes/ }), 'Moved')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Deactivate' }))
    expect(await within(dialog).findByText(/Couldn't deactivate the accounts/)).toBeInTheDocument()
    expect(within(dialog).getByRole('textbox', { name: /Notes/ })).toHaveValue('Moved')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('1 account deactivated')).toBeInTheDocument()
  })
})

describe('Transfer', () => {
  const account = active[0]

  it('asks for a user, leaves out the current rep, and moves the account', async () => {
    await openWithChecked(account.accountNumber)
    await choose('Transfer')
    const dialog = await screen.findByRole('dialog', { name: 'Transfer 1 account' })
    await within(dialog).findByRole('radio', { name: /Sam Whitaker/ })
    expect(within(dialog).queryByRole('radio', { name: new RegExp(account.accountRep) })).toBeNull()
    expect(within(dialog).getByRole('radio', { name: /Lee Fontaine/ })).toBeDisabled()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Transfer' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Please select a user')

    await userEvent.type(within(dialog).getByRole('searchbox', { name: 'Search users' }), 'whit')
    expect(within(dialog).getAllByRole('radio')).toHaveLength(1)
    await userEvent.click(within(dialog).getByRole('radio', { name: /Sam Whitaker/ }))
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Transfer' }))

    expect(await screen.findByText('1 account transferred to Sam Whitaker')).toBeInTheDocument()
    await find(account.accountNumber)
    expect(within(rowOf(account.accountNumber)).getByText('Sam Whitaker')).toBeInTheDocument()
  })

  it('keeps the checks when cancelled', async () => {
    await openWithChecked(account.accountNumber)
    await choose('Transfer')
    const dialog = await screen.findByRole('dialog', { name: 'Transfer 1 account' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText('1 selected')).toBeInTheDocument()
  })

  it('keeps the picked user when saving fails', async () => {
    server.use(http.post('/api/accounts/transfer', () => new HttpResponse(null, { status: 500 })))
    await openWithChecked(account.accountNumber)
    await choose('Transfer')
    const dialog = await screen.findByRole('dialog', { name: 'Transfer 1 account' })
    await userEvent.click(await within(dialog).findByRole('radio', { name: /Sam Whitaker/ }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Transfer' }))
    expect(await within(dialog).findByText(/Couldn't transfer the accounts/)).toBeInTheDocument()
    expect(within(dialog).getByRole('radio', { name: /Sam Whitaker/ })).toBeChecked()
    expect(within(dialog).getByRole('button', { name: 'Try again' })).toBeEnabled()
  })
})

describe('Download', () => {
  const lines = () => vi.mocked(downloadCsv).mock.calls[0][1].trimEnd().split('\r\n')

  it('saves only the checked rows', async () => {
    await openWithChecked(active[0].accountNumber, inactive[0].accountNumber)
    await choose('Download')
    expect(await screen.findByText('Accounts.csv downloaded with 2 rows')).toBeInTheDocument()
    expect(vi.mocked(downloadCsv).mock.calls[0][0]).toBe('Accounts.csv')
    expect(lines()[0]).toBe('Account #,Name,Phone,Account Rep,Source,Sites,Last Modified,Status')
    expect(lines()).toHaveLength(3)
  })

  it('saves every matching row when none are checked', async () => {
    await openWithChecked()
    await pickFilter(/^Inactive \d+$/)
    await choose('Download all')
    await waitFor(() => expect(downloadCsv).toHaveBeenCalled())
    expect(lines()).toHaveLength(inactive.length + 1)
  })
})

describe('Manage Columns', () => {
  // Found even while the panel covers the page.
  const headings = () =>
    within(screen.getByRole('table', { name: 'Accounts', hidden: true }))
      .getAllByRole('columnheader', { hidden: true })
      .map((h) => h.textContent)

  it('shows and hides columns on Apply, remembers them, and resets', async () => {
    localStorage.setItem('ss360-columns-accounts', '[{"id":"gone","visible":true}, 7')
    await openWithChecked()
    expect(headings()).toHaveLength(8) // damaged settings are ignored

    await choose('Manage Columns')
    let panel = await screen.findByRole('dialog', { name: 'Manage Columns' })
    expect(within(panel).getAllByRole('checkbox')).toHaveLength(16)
    await userEvent.click(within(panel).getByRole('checkbox', { name: 'Email' }))
    await userEvent.click(within(panel).getByRole('checkbox', { name: 'Phone' }))
    await userEvent.click(within(panel).getByRole('button', { name: 'Freeze Status' }))
    expect(headings()).toContain('Phone') // nothing changes yet
    await userEvent.click(within(panel).getByRole('button', { name: 'Apply' }))
    const changed = [
      'Account #',
      'Name',
      'Status',
      'Email',
      'Account Rep',
      'Source',
      'Sites',
      'Last Modified',
    ]
    expect(headings()).toEqual(changed)
    const saved = JSON.parse(localStorage.getItem('ss360-columns-accounts')!)
    expect(saved).toContainEqual({ id: 'phone', visible: false, frozen: false })

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await choose('Manage Columns')
    panel = await screen.findByRole('dialog', { name: 'Manage Columns' })
    await userEvent.click(within(panel).getByRole('button', { name: 'Reset to default' }))
    await userEvent.click(within(panel).getByRole('button', { name: 'Cancel' }))
    expect(headings()).toEqual(changed)
  })

  it("won't hide the last column", async () => {
    localStorage.setItem('ss360-columns-accounts', '[{"id":"name","visible":true}]')
    renderRoute('/accounts')
    await screen.findByRole('table', { name: 'Accounts' })
    await choose('Manage Columns')
    const panel = await screen.findByRole('dialog', { name: 'Manage Columns' })
    const shown = within(panel)
      .getAllByRole('checkbox')
      .filter((c) => (c as HTMLInputElement).checked)
    for (const box of shown.slice(1)) await userEvent.click(box)
    expect(shown[0]).toBeDisabled()
  })
})
