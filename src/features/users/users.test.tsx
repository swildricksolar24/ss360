import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { NewUser } from '../../api/types'
import { accounts as sampleAccounts, users } from '../../mocks/data/dealer'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'
import {
  areas,
  boxState,
  inMenu,
  newRolePermissions,
  samePermissions,
  setInMenu,
  setPermission,
} from './permissions'

const [dashboard, accounts, sites] = areas

describe('permission rules, as on the live form', () => {
  it('starts a new role with everything, and reports read-only', () => {
    expect(newRolePermissions.reports).toEqual(['read'])
    expect(newRolePermissions['settings.smtp']).toEqual(['read', 'write', 'delete'])
  })

  it('brings Read along with Write and Delete, and locks it', () => {
    const wrote = setPermission({}, ['sites'], 'write', true)
    expect(wrote.sites).toEqual(['read', 'write'])
    expect(boxState(wrote, ['sites'], 'read').locked).toBe(true)
    expect(setPermission(wrote, ['sites'], 'read', false).sites).toEqual(['read', 'write'])
    const readOnly = setPermission(wrote, ['sites'], 'write', false)
    expect(boxState(readOnly, ['sites'], 'read').locked).toBe(false)
    expect(setPermission(readOnly, ['sites'], 'read', false).sites).toEqual([])
  })

  it('ties the side menu to what can be read', () => {
    const off = setInMenu(newRolePermissions, accounts, false)
    expect(accounts.features.every((f) => off[f.id].length === 0)).toBe(true)
    expect(inMenu(off, accounts)).toBe(false)
    const on = setInMenu(off, accounts, true)
    expect(on['accounts.list']).toEqual(['read'])
    expect(on['accounts.chats']).toEqual([])
    expect(inMenu(on, accounts)).toBe(true)
  })

  it('always leaves the dashboard readable', () => {
    expect(setPermission(newRolePermissions, ['dashboard'], 'all', false).dashboard).toEqual(['read'])
    expect(inMenu({ dashboard: ['read'] }, dashboard)).toBe(true)
  })

  it('compares roles whether or not empty features are listed', () => {
    expect(samePermissions({ sites: [] }, {})).toBe(true)
    expect(samePermissions({ sites: ['read'] }, {})).toBe(false)
    expect(boxState({ sites: ['read'] }, [sites.features[0].id], 'all')).toMatchObject({
      checked: false,
      some: true,
    })
  })
})

async function openForm(path: string, name: string) {
  renderRoute(path)
  const button = await screen.findByRole('button', { name })
  await waitFor(() => expect(button).toBeEnabled())
  await userEvent.click(button)
  const form = within(await screen.findByRole('dialog', { name }))
  return {
    ...form,
    button,
    submit: () => userEvent.click(form.getByRole('button', { name })),
    // Pasting is one change, where typing would draw the whole form again for each letter.
    type: async (label: RegExp, text: string) => {
      await userEvent.click(form.getByRole('textbox', { name: label }))
      await userEvent.paste(text)
    },
    tab: (label: string) => userEvent.click(form.getByRole('tab', { name: label })),
    box: (label: string) => form.getByRole('checkbox', { name: label }),
  }
}
type OpenForm = Awaited<ReturnType<typeof openForm>>
async function fillDetails(form: OpenForm) {
  await form.type(/^Name/, 'Pat Sample')
  await form.type(/^Email/, 'pat.sample@example.com')
  await form.type(/^Phone/, '480-555-0199')
}

describe('add role', () => {
  it('adds the role to the list', async () => {
    const form = await openForm('/settings/roles', 'Add Role')
    await form.submit()
    expect(await form.findByText('Enter a name for the role')).toBeInTheDocument()
    await form.type(/^Role Name/, 'order coordinator')
    await form.submit()
    expect(await form.findByText('There is already a role with this name')).toBeInTheDocument()
    await form.type(/^Role Name/, ' 2')
    await form.submit()
    expect(await screen.findByText('The role order coordinator 2 was added.')).toBeInTheDocument()
    expect(
      within(screen.getByRole('table', { name: 'Roles' })).getByText('order coordinator 2'),
    ).toBeInTheDocument()
    await waitFor(() => expect(form.button).toHaveFocus())
  })

  it('opens an area to its features, and an area checkbox changes them all', async () => {
    const form = await openForm('/settings/roles', 'Add Role')
    expect(form.queryByRole('checkbox', { name: 'Accounts, Notes: Write' })).not.toBeInTheDocument()
    await userEvent.click(form.getByRole('button', { name: 'Accounts' }))
    await userEvent.click(form.box('Accounts, Notes: Write'))
    expect(form.box('Accounts: Write')).toHaveAttribute('data-indeterminate', 'true')
    await userEvent.click(form.box('Accounts: Write'))
    expect(form.box('Accounts, Notes: Write')).toBeChecked()
    await userEvent.click(form.getByRole('switch', { name: 'Accounts: Display in Side Menu' }))
    expect(form.box('Accounts, Notes: Read')).not.toBeChecked()
    expect(form.getByRole('switch', { name: 'Dashboard: Display in Side Menu' })).toBeDisabled()
  })
})

describe('add user', () => {
  it('needs only the details, and starts from the new user defaults', async () => {
    let sent: NewUser | undefined
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST') sent = (await request.clone().json()) as NewUser
    })
    const form = await openForm('/users', 'Add User')
    await fillDetails(form)
    await form.submit()
    expect(await screen.findByText('Pat Sample was added.')).toBeInTheDocument()
    const row = within(screen.getByRole('table', { name: 'Users' })).getByRole('row', { name: /Pat Sample/ })
    expect(row).toHaveTextContent('Energy Consultant')
    expect(sent?.newRole).toBeNull()
    expect(sent?.defaults.residential.panelMaker).toBe('Panasonic')
    server.events.removeAllListeners()
  })

  it('checks the details, and an email that is already used', async () => {
    const form = await openForm('/users', 'Add User')
    await form.submit()
    expect(await form.findByText("Enter the user's name")).toBeInTheDocument()
    expect(form.getByText('Enter a 10-digit phone number')).toBeInTheDocument()
    await waitFor(() => expect(form.getByRole('textbox', { name: /^Name/ })).toHaveFocus())
    await form.type(/^Email/, 'Dana.Dealer@example.com')
    await form.submit()
    expect(await form.findByText('There is already a user with this email')).toBeInTheDocument()
  })

  it('shows the tab that has the problem', async () => {
    const form = await openForm('/users', 'Add User')
    await fillDetails(form)
    await form.tab('System Settings')
    await userEvent.clear(form.getByRole('textbox', { name: /^Adders/ }))
    await form.type(/^Adders/, 'ten')
    await form.tab('User Details')
    await form.submit()
    expect(await form.findByText('Enter a number, like 10')).toBeInTheDocument()
    expect(form.getByRole('tab', { name: 'System Settings' })).toHaveAttribute('aria-selected', 'true')
  })

  it('saves changed permissions as a new role, and leaves the old one alone', async () => {
    const form = await openForm('/settings/users', 'Add User')
    await fillDetails(form)
    await form.tab('Config Settings')
    expect(form.queryByRole('textbox', { name: /^Role Name/ })).not.toBeInTheDocument()
    await userEvent.click(form.box('Reports: Read'))
    await form.submit()
    expect(await form.findByText('Enter a name for the role')).toBeInTheDocument()
    await form.type(/^Role Name/, 'Consultant with reports')
    await form.submit()
    expect(
      await screen.findByText('Pat Sample was added, with the new role Consultant with reports.'),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Roles' }))
    const roles = within(await screen.findByRole('table', { name: 'Roles' }))
    expect(await roles.findByText('Consultant with reports')).toBeInTheDocument()
    expect(roles.getByText('Energy Consultant')).toBeInTheDocument()
  })

  it('keeps what was typed when saving fails, and asks before closing', async () => {
    server.use(http.post('/api/users', () => new HttpResponse(null, { status: 500 })))
    const form = await openForm('/users', 'Add User')
    await fillDetails(form)
    await form.submit()
    expect(await form.findByText(/Couldn't add the user/)).toBeInTheDocument()
    expect(form.getByRole('textbox', { name: /^Name/ })).toHaveValue('Pat Sample')
    await userEvent.click(form.getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByText('Discard this form?')).toBeInTheDocument()
  })

  it('says so when the form cannot open', async () => {
    server.use(http.get('/api/settings/system', () => new HttpResponse(null, { status: 500 })))
    renderRoute('/users')
    await userEvent.click(await screen.findByRole('button', { name: 'Add User' }))
    expect(await screen.findByText(/Couldn't open the form/)).toBeInTheDocument()
  })
})

describe('edit user', () => {
  const consultant = users.find((u) => u.role === 'Energy Consultant' && u.status === 'Active')!
  const inactive = users.find((u) => u.status === 'Inactive')!
  const theirs = sampleAccounts.filter((a) => a.accountRep === consultant.name)
  const list = () => within(screen.getByRole('table', { name: 'Users' }))

  async function openUser(name: string, path = '/users') {
    await userEvent.click(await screen.findByRole('button', { name }))
    const form = within(await screen.findByRole('dialog', { name: 'Edit User' }))
    return {
      ...form,
      path,
      save: () => userEvent.click(form.getByRole('button', { name: 'Save changes' })),
      retype: async (label: RegExp, text: string) => {
        await userEvent.clear(form.getByRole('textbox', { name: label }))
        await userEvent.click(form.getByRole('textbox', { name: label }))
        await userEvent.paste(text)
      },
      act: async (action: string) => {
        await userEvent.click(form.getByRole('button', { name: `Actions for ${name}` }))
        await userEvent.click(await screen.findByRole('menuitem', { name: action }))
      },
    }
  }

  it('starts from what is saved, and updates the list and their accounts', async () => {
    renderRoute('/users')
    const form = await openUser(consultant.name)
    expect(form.getByRole('textbox', { name: /^Name/ })).toHaveValue(consultant.name)
    expect(form.getByText(consultant.email)).toBeInTheDocument()
    expect(form.queryByRole('textbox', { name: /^Email/ })).not.toBeInTheDocument()
    await form.retype(/^Name/, 'Pat Sample')
    await userEvent.click(form.getByRole('combobox', { name: /^Role/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Dealer Manager' }))
    await form.save()
    expect(await screen.findByText('Pat Sample was updated.')).toBeInTheDocument()
    expect(list().getByRole('row', { name: /Pat Sample/ })).toHaveTextContent('Dealer Manager')
    // What was saved is there the next time it opens.
    const again = await openUser('Pat Sample')
    expect(again.getByRole('combobox', { name: /^Role/ })).toHaveTextContent('Dealer Manager')
    await again.act('Transfer Accounts')
    expect(
      await screen.findByRole('dialog', { name: new RegExp(`^Transfer ${theirs.length} account`) }),
    ).toBeInTheDocument()
  })

  it('checks the details, and keeps them when saving fails', async () => {
    server.use(http.put('/api/users/:id', () => new HttpResponse(null, { status: 500 })))
    renderRoute('/users')
    const form = await openUser(consultant.name)
    await userEvent.clear(form.getByRole('textbox', { name: /^Name/ }))
    await form.save()
    expect(await form.findByText("Enter the user's name")).toBeInTheDocument()
    await form.retype(/^Name/, 'Pat Sample')
    await form.save()
    expect(await form.findByText(/Couldn't save the changes/)).toBeInTheDocument()
    expect(form.getByRole('textbox', { name: /^Name/ })).toHaveValue('Pat Sample')
  })

  it('deactivates with a note, and activates again', async () => {
    renderRoute('/users')
    const form = await openUser(consultant.name)
    await form.act('Deactivate')
    const ask = within(await screen.findByRole('dialog', { name: `Deactivate ${consultant.name}?` }))
    await userEvent.type(ask.getByRole('textbox', { name: /^Notes/ }), 'On leave')
    await userEvent.click(ask.getByRole('button', { name: 'Deactivate' }))
    expect(await screen.findByText(`${consultant.name} was deactivated.`)).toBeInTheDocument()
    // The form stays open, with the note in it.
    expect(await form.findByRole('textbox', { name: /^Deactivate Notes/ })).toHaveValue('On leave')
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1))
    await form.act('Activate')
    await userEvent.click(
      within(await screen.findByRole('dialog', { name: /^Activate/ })).getByRole('button', {
        name: 'Activate',
      }),
    )
    expect(await screen.findByText(`${consultant.name} was activated.`)).toBeInTheDocument()
  })

  it('locks someone, who then moves to "Locked" and can only be unlocked', async () => {
    renderRoute('/users')
    const form = await openUser(consultant.name)
    await form.act('Lock')
    const ask = within(await screen.findByRole('dialog', { name: `Lock ${consultant.name}?` }))
    await userEvent.click(ask.getByRole('button', { name: 'Lock' }))
    expect(await form.findByText('Locked')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1))
    await userEvent.click(form.getByRole('button', { name: /^Actions for/ }))
    expect(await screen.findByRole('menuitem', { name: 'Unlock' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Deactivate' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Reset Password' })).not.toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(form.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(list().queryByRole('row', { name: new RegExp(consultant.name) })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('combobox', { name: 'Status' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Locked' }))
    expect(list().getByRole('row', { name: new RegExp(consultant.name) })).toHaveTextContent('Locked')
  })

  it('sends a password reset link', async () => {
    renderRoute('/settings/users')
    const form = await openUser(consultant.name)
    await form.act('Reset Password')
    await userEvent.click(await screen.findByRole('button', { name: 'Send link' }))
    expect(await screen.findByText(`Password reset link sent to ${consultant.email}.`)).toBeInTheDocument()
  })

  it('opens someone inactive, and sends your own name to your settings', async () => {
    renderRoute('/users')
    expect(await screen.findByRole('link', { name: 'Dana Dealer' })).toHaveAttribute(
      'href',
      '/settings/dealer',
    )
    await userEvent.click(screen.getByRole('combobox', { name: 'Status' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Inactive' }))
    const form = await openUser(inactive.name)
    expect(form.getByRole('textbox', { name: /^Deactivate Notes/ })).toBeInTheDocument()
  })

  it('says so when the user cannot open', async () => {
    server.use(http.get('/api/users/:id', () => new HttpResponse(null, { status: 500 })))
    renderRoute('/users')
    await userEvent.click(await screen.findByRole('button', { name: consultant.name }))
    expect(await screen.findByText(/Couldn't open the user/, {}, { timeout: 4000 })).toBeInTheDocument()
  })
})
