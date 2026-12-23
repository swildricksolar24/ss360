import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../../mocks/node'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { accountErrors, accountFromForm, emptyAccount } from './newAccount'
import type { PhoneRow } from './person'

const filled = { ...emptyAccount, name: ' Pat Sample ', email: 'pat.sample@example.com' }
const phone = (id: number, number: string, smsOptIn: boolean | null = null): PhoneRow => ({
  id,
  type: id === 1 ? 'Cell' : 'Work',
  number,
  smsOptIn,
})

describe('what is checked and saved', () => {
  it('needs a name and an email, and nothing else', () => {
    expect(Object.keys(accountErrors(emptyAccount))).toEqual(['name', 'email'])
    expect(accountErrors(filled)).toEqual({})
  })

  it('checks each phone, and each CC and BCC email', () => {
    const errors = accountErrors({
      ...filled,
      cc: 'a@example.com, b@example.com',
      bcc: 'a@example.com, nope',
      phones: [phone(1, '480 555 0199'), phone(2, '555')],
    })
    expect(errors.cc).toBeUndefined()
    expect(errors.bcc).toMatch(/^nope isn't a valid email/)
    expect(errors.phones).toEqual({ 2: 'Enter a 10-digit phone number' })
  })

  it('turns SMS on for a typed number, unless it was turned off', () => {
    const { phones } = accountFromForm({
      ...filled,
      phones: [phone(1, '4805550199'), phone(2, '602-555-0142', false)],
      primaryPhone: 2,
    })
    expect(phones).toEqual([
      { type: 'Cell', number: '(480) 555-0199', smsOptIn: true, primary: false },
      { type: 'Work', number: '(602) 555-0142', smsOptIn: false, primary: true },
    ])
  })

  it('makes the first number primary when the one picked is blank', () => {
    const { phones } = accountFromForm({
      ...filled,
      phones: [phone(1, '4805550199'), phone(2, '')],
      primaryPhone: 2,
    })
    expect(phones).toMatchObject([{ type: 'Cell', primary: true }])
  })

  it('leaves out answers that no longer apply', () => {
    const typed = { ...filled, referredBy: 'Blake Sample', company: 'Sample LLC', title: 'Owner' }
    expect(accountFromForm(typed)).toMatchObject({ referredBy: null, company: null, title: null })
    expect(accountFromForm({ ...typed, source: 'Referral', isBusiness: true })).toMatchObject({
      name: 'Pat Sample',
      referredBy: 'Blake Sample',
      company: 'Sample LLC',
      title: 'Owner',
    })
  })
})

async function openForm(path = '/accounts') {
  renderRoute(path)
  const button = await screen.findByRole('button', { name: 'Add Account' })
  await userEvent.click(button)
  const form = within(await screen.findByRole('dialog', { name: 'Add New Account' }))
  const type = async (label: RegExp, text: string) => {
    await userEvent.click(form.getByRole('textbox', { name: label }))
    await userEvent.paste(text)
  }
  return {
    ...form,
    button,
    type,
    press: (name: string) => userEvent.click(form.getByRole('button', { name })),
  }
}
async function fillIn(form: Awaited<ReturnType<typeof openForm>>) {
  await form.type(/^Legal Name/, 'Pat Sample')
  await form.type(/^Email/, 'pat.sample@example.com')
}

describe('the Add Account window', () => {
  it('Add Site Later adds the account to the list, and its page asks for a site', async () => {
    const form = await openForm()
    await fillIn(form)
    await form.press('Add Site Later')
    expect(await screen.findByText('Pat Sample was added, without a site.')).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Pat Sample/ })).toHaveTextContent('Self-generated')
    await waitFor(() => expect(form.button).toHaveFocus())

    await userEvent.click(screen.getByRole('link', { name: 'Open account' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Pat Sample' })).toBeInTheDocument()
    expect(screen.getByText('No sites yet.')).toBeInTheDocument()
    const step = screen.getByRole('heading', { level: 3, name: 'Add a site' })
    const region = within(step.closest('section')!)
    await userEvent.click(region.getByRole('button', { name: 'Add Site' }))
    expect(await screen.findByRole('dialog', { name: 'Add New Site' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await userEvent.click(accountLink('Activity Log'))
    expect(screen.getByRole('table', { name: 'Activity Log' })).toHaveTextContent('Account created')
    await userEvent.click(accountLink('Chats'))
    expect(screen.getByText(/^No sites yet. Each site has its own chat/)).toBeInTheDocument()
  })

  it('Add Site saves the account, then goes on to the site form', async () => {
    const form = await openForm('/dashboard')
    await fillIn(form)
    await form.press('Add Site')
    const site = within(await screen.findByRole('dialog', { name: 'Add New Site' }))
    expect(site.getByText(/^Pat Sample · Account C\d+$/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Add New Account' })).not.toBeInTheDocument()
    await userEvent.click(site.getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByText('Pat Sample was added, without a site.')).toBeInTheDocument()
    await waitFor(() => expect(form.button).toHaveFocus())
  })

  it('marks what is missing, from either button', async () => {
    const form = await openForm()
    await form.press('Add Site Later')
    expect(await form.findByText("Enter the customer's full legal name")).toBeInTheDocument()
    await waitFor(() => expect(form.getByRole('textbox', { name: /^Legal Name/ })).toHaveFocus())
  })

  it('takes several phones, and moves primary when that one is removed', async () => {
    const form = await openForm()
    expect(form.queryByRole('radio', { name: 'Primary' })).not.toBeInTheDocument()
    await form.press('Add another phone')
    const second = within(form.getByRole('group', { name: 'Phone 2' }))
    expect(second.getByRole('combobox', { name: /^Phone Type/ })).toHaveTextContent('Cell 2')
    await userEvent.click(second.getByRole('radio', { name: 'Primary' }))
    await form.press('Remove phone 2')
    await form.press('Add another phone')
    const first = within(form.getByRole('group', { name: 'Phone 1' }))
    expect(first.getByRole('radio', { name: 'Primary' })).toBeChecked()
  })

  it('asks who referred them, from a list or by typing a new name', async () => {
    const form = await openForm()
    await userEvent.click(form.getByRole('combobox', { name: /^Source/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Referral' }))
    const who = await form.findByRole('combobox', { name: /^Referred By/ })
    await userEvent.click(who)
    await userEvent.paste('Someone New')
    expect(who).toHaveValue('Someone New')
  })

  it('keeps the answers when saving fails, with both buttons still named', async () => {
    server.use(http.post('/api/accounts', () => new HttpResponse(null, { status: 500 })))
    const form = await openForm()
    await fillIn(form)
    await form.press('Add Site Later')
    expect(await form.findByText(/Couldn't add the account/)).toBeInTheDocument()
    expect(form.getByRole('button', { name: 'Add Site' })).toBeEnabled()
    expect(form.getByRole('textbox', { name: /^Legal Name/ })).toHaveValue('Pat Sample')
  })
})
