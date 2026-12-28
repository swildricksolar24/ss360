import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'

const saveButton = () => screen.getByRole('button', { name: 'Save changes' })
const field = (name: RegExp) => screen.getByRole('textbox', { name })
async function retype(name: RegExp, text: string) {
  await userEvent.clear(field(name))
  if (text) await userEvent.type(field(name), text)
}
const saved = () => screen.findByText('Settings saved.')
const picture = (name: string, type: string, bytes = 10) => new File([new Uint8Array(bytes)], name, { type })

describe('settings', () => {
  it('opens from the profile menu on Dealer Information, with the live tabs', async () => {
    const { router } = renderRoute('/orders')
    await userEvent.click(await screen.findByRole('button', { name: 'Your profile' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Settings' }))
    expect(await screen.findByRole('form', { name: 'Dealer Information' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/settings/dealer')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Dealer Information',
      'System',
      'Proposals',
      'Roles',
      'Users',
    ])
  })

  it('sends an unknown tab to Dealer Information', async () => {
    const { router } = renderRoute('/settings/nope')
    await screen.findByRole('form', { name: 'Dealer Information' })
    expect(router.state.location.pathname).toBe('/settings/dealer')
  })
})

describe('dealer information', () => {
  it('saves, stays on the page, and updates the name in the left menu', async () => {
    renderRoute('/settings/dealer')
    await screen.findByRole('form', { name: 'Dealer Information' })
    expect(saveButton()).toBeDisabled()
    await retype(/^Name \*|^Name$/, 'Robin Sample')
    await userEvent.click(saveButton())
    expect(await saved()).toBeInTheDocument()
    expect(saveButton()).toBeDisabled()
    // The left menu's profile card has the new name too.
    expect(screen.getByRole('button', { name: 'Your profile' })).toHaveTextContent('Robin Sample')
    await userEvent.click(screen.getByRole('button', { name: 'Your profile' }))
    expect(await screen.findByRole('menu', { name: 'Your profile' })).toBeInTheDocument()
    expect(screen.getAllByText('Robin Sample')).toHaveLength(2)
  })

  it('never asks for an email password', async () => {
    const { container } = renderRoute('/settings/dealer')
    await screen.findByRole('form', { name: 'Dealer Information' })
    expect(screen.queryByRole('textbox', { name: /^Email ID/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch', { name: 'Use Your Own Email ID for Outgoing Emails' }))
    expect(field(/^Email ID/)).toHaveValue('dana.dealer@example.com')
    expect(container.ownerDocument.querySelector('input[type="password"]')).toBeNull()
  })

  it('checks the answers, including a billing address only when it is used', async () => {
    renderRoute('/settings/dealer')
    await screen.findByRole('form', { name: 'Dealer Information' })
    await retype(/^Routing Number/, '123')
    await userEvent.click(screen.getByRole('switch', { name: 'Different Billing Address' }))
    await userEvent.click(saveButton())
    expect(await screen.findByText('Enter the 9-digit routing number')).toBeInTheDocument()
    expect(screen.getAllByText('Enter the street address')).toHaveLength(1)
    await userEvent.click(screen.getByRole('switch', { name: 'Different Billing Address' }))
    await retype(/^Routing Number/, '000000000')
    expect(saveButton()).toBeDisabled()
  })

  it('keeps residential and commercial proposal parts apart', async () => {
    renderRoute('/settings/dealer')
    await screen.findByRole('form', { name: 'Dealer Information' })
    const cashFlow = () => screen.getByRole('switch', { name: 'Cash Flow' })
    expect(cashFlow()).not.toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: 'Commercial' }))
    expect(cashFlow()).toBeChecked()
    await userEvent.click(cashFlow())
    await userEvent.click(screen.getByRole('button', { name: 'Residential' }))
    expect(cashFlow()).not.toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: 'Undo changes' }))
    await userEvent.click(screen.getByRole('button', { name: 'Commercial' }))
    expect(cashFlow()).toBeChecked()
  })

  it('takes a JPG or PNG up to 500 KB as the picture', async () => {
    renderRoute('/settings/dealer')
    await screen.findByRole('form', { name: 'Dealer Information' })
    const input = screen.getByLabelText('Upload image', { selector: 'input' })
    const user = userEvent.setup({ applyAccept: false })
    await user.upload(input, picture('me.gif', 'image/gif'))
    expect(await screen.findByText('Pick a JPG or PNG picture')).toBeInTheDocument()
    await user.upload(input, picture('big.png', 'image/png', 501 * 1024))
    expect(await screen.findByText('Pick a picture of 500 KB or less')).toBeInTheDocument()
    await user.upload(input, picture('me.png', 'image/png'))
    expect(await screen.findByRole('img', { name: 'Profile Image now' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove profile image' }))
    expect(saveButton()).toBeDisabled()
  })

  it('keeps the answers when saving fails, and asks before leaving', async () => {
    server.use(http.put('/api/settings/dealer', () => new HttpResponse(null, { status: 500 })))
    const { router } = renderRoute('/settings/dealer')
    await screen.findByRole('form', { name: 'Dealer Information' })
    await retype(/^Name in Proposal/, 'Sample Solar')
    await userEvent.click(saveButton())
    expect(await screen.findByText(/Couldn't save the settings/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'System' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Keep editing' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(router.state.location.pathname).toBe('/settings/dealer')
    expect(field(/^Name in Proposal/)).toHaveValue('Sample Solar')
  })
})

describe('system settings', () => {
  it('shows the set with a problem when saving from another one', async () => {
    renderRoute('/settings/system')
    await screen.findByRole('form', { name: 'System' })
    await userEvent.click(screen.getByRole('button', { name: 'New User Default' }))
    await retype(/^Battery \(%\)/, 'ten')
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }))
    await userEvent.click(saveButton())
    expect(await screen.findByText('Enter a number, like 10')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New User Default' })).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(field(/^Battery \(%\)/)).toHaveFocus())
  })

  it('offers models and an assembly that fit the manufacturer', async () => {
    renderRoute('/settings/system')
    await screen.findByRole('form', { name: 'System' })
    await userEvent.click(screen.getByRole('combobox', { name: /^Panel Manufacturer/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'REC' }))
    expect(screen.getByRole('combobox', { name: /^Panel Model/ })).toHaveTextContent('REC 405 W (sample)')
    expect(screen.getByRole('combobox', { name: /^Assembly/ })).toHaveTextContent(
      'REC + Tesla + Racking (sample)',
    )
  })

  it('fills in the standard values, and saves them only on Save changes', async () => {
    let sent = 0
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PUT') sent += 1
    })
    renderRoute('/settings/system')
    await screen.findByRole('form', { name: 'System' })
    expect(field(/^System \(%\)/)).toHaveValue('12.5')
    await userEvent.click(screen.getByRole('button', { name: 'Reset to default' }))
    expect(field(/^System \(%\)/)).toHaveValue('10')
    expect(sent).toBe(0)
    await userEvent.click(saveButton())
    await saved()
    expect(sent).toBe(1)
    server.events.removeAllListeners()
  })
})

describe('proposal settings', () => {
  it('adds, picks and removes a brand color', async () => {
    renderRoute('/settings/proposals')
    await screen.findByRole('form', { name: 'Proposals' })
    const colors = within(screen.getByRole('group', { name: 'Primary' }))
    await userEvent.type(field(/^Add a primary color/), 'blue{Enter}')
    expect(await screen.findByText('Enter a color like #336699')).toBeInTheDocument()
    await retype(/^Add a primary color/, '#336699{Enter}')
    expect(colors.getByRole('radio', { name: '#336699' })).toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: 'Remove #336699' }))
    expect(colors.getAllByRole('radio')).toHaveLength(1)
    expect(colors.getByRole('radio')).toBeChecked()
  })

  it('picks a template and adds a background', async () => {
    renderRoute('/settings/proposals')
    await screen.findByRole('form', { name: 'Proposals' })
    await userEvent.click(screen.getByRole('radio', { name: 'Template 2' }))
    await userEvent.upload(
      screen.getByLabelText('Upload solar background', { selector: 'input' }),
      picture('roof.jpg', 'image/jpeg'),
    )
    expect(await screen.findByRole('radio', { name: 'Your picture 1' })).toBeChecked()
    await userEvent.click(saveButton())
    await saved()
    await userEvent.click(screen.getByRole('tab', { name: 'Roles' }))
    await screen.findByRole('table', { name: 'Roles' })
    await userEvent.click(screen.getByRole('tab', { name: 'Proposals' }))
    expect(await screen.findByRole('radio', { name: 'Template 2' })).toBeChecked()
  })
})

describe('roles and users', () => {
  it.each([
    ['roles', 'Roles', 'Add Role'],
    ['users', 'Users', 'Add User'],
  ])('lists %s, with a button to add one', async (tab, table, add) => {
    renderRoute(`/settings/${tab}`)
    expect(await screen.findByRole('table', { name: table })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('button', { name: add })).toBeInTheDocument()
  })
})
