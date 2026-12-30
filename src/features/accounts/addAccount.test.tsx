import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../../mocks/node'
import { accountLink, siteSwitch } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { emptySite, isBlankSite } from '../sites/siteForm'
import { accountErrors, accountFromForm, emptyAccount } from './newAccount'
import type { PhoneRow } from './person'
import { openRequests } from '../../test/accountRequests'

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

  it('counts a property as left blank until something about it is filled in', () => {
    expect(isBlankSite(emptySite)).toBe(true)
    expect(isBlankSite({ ...emptySite, address: '   ', usagePeriod: 'Annual' })).toBe(true)
    expect(isBlankSite({ ...emptySite, energyBill: '185' })).toBe(false)
    expect(isBlankSite({ ...emptySite, type: 'Commercial' })).toBe(false)
    expect(isBlankSite({ ...emptySite, state: 'Arizona' })).toBe(false)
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
  const form = within(await screen.findByRole('dialog', { name: 'Add Account' }))
  const type = async (label: RegExp, text: string) => {
    await userEvent.click(form.getByRole('textbox', { name: label }))
    await userEvent.paste(text)
  }
  const press = (name: string) => userEvent.click(form.getByRole('button', { name }))
  const pick = async (label: RegExp, option: string) => {
    await userEvent.click(form.getByRole('combobox', { name: label }))
    await userEvent.click(await screen.findByRole('option', { name: option }))
  }
  return { ...form, button, type, press, pick }
}
type Form = Awaited<ReturnType<typeof openForm>>

async function fillCustomer(form: Form) {
  await form.type(/^Legal Name/, 'Pat Sample')
  await form.type(/^Email/, 'pat.sample@example.com')
}
async function fillAddress(form: Form) {
  await form.type(/^Address/, '410 Palo Verde Ln')
  await form.type(/^City/, 'Tempe')
  await form.pick(/^State/, 'Arizona')
  await form.type(/^Zip/, '85282')
}

describe('the Add Account window', () => {
  it('opens the new account on the site entered on the Property step', async () => {
    const form = await openForm('/dashboard')
    expect(form.getByRole('tab', { name: 'Customer' })).toHaveAttribute('aria-selected', 'true')
    expect(form.getByRole('tab', { name: 'Property (Optional)' })).toBeDisabled()
    await fillCustomer(form)
    await form.press('Next')
    expect(form.getByRole('tab', { name: 'Property (Optional)' })).toHaveAttribute('aria-selected', 'true')
    expect(form.queryByText('(optional)')).not.toBeInTheDocument()
    expect(form.getByRole('textbox', { name: /^Address/ })).not.toBeRequired()
    expect(form.getByText('pat.sample@example.com', { exact: false })).toBeInTheDocument()
    expect(form.getByRole('img', { name: /^Map preview, waiting/ })).toBeInTheDocument()
    await fillAddress(form)
    expect(form.getByRole('textbox', { name: /^Address/ })).toBeRequired()
    expect(
      form.getByRole('img', { name: 'Map preview: 410 Palo Verde Ln, Tempe, Arizona 85282' }),
    ).toBeInTheDocument()
    await form.press('Create Account')

    expect(await screen.findByRole('heading', { level: 1, name: 'Pat Sample' })).toBeInTheDocument()
    expect(screen.getByText('Pat Sample was added.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    // The account menu names the new site.
    await waitFor(() => expect(siteSwitch()).toHaveAccessibleName(/410 Palo Verde Ln/))
    // With a site, Add Proposal is the main button.
    const adds = within(screen.getByRole('group', { name: 'Add to the account' }))
    expect(adds.getByRole('button', { name: 'Add Proposal' })).toHaveClass('MuiButton-contained')
    expect(adds.getByRole('button', { name: 'Add Site' })).toHaveClass('MuiButton-outlined')
  })

  it('creates the account from the first step, with no property, and keeps the note', async () => {
    const form = await openForm()
    await fillCustomer(form)
    await form.type(/^Notes/, 'Call back after the HOA meets.')
    await form.press('Create Account')

    expect(await screen.findByRole('heading', { level: 1, name: 'Pat Sample' })).toBeInTheDocument()
    expect(screen.getByText('No sites yet. Add one to start a proposal.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Site:/ })).not.toBeInTheDocument()
    // With no site, the header's Add Site is the main button, and the Address card's is not.
    const adds = within(screen.getByRole('group', { name: 'Add to the account' }))
    expect(adds.getByRole('button', { name: 'Add Site' })).toHaveClass('MuiButton-contained')
    expect(adds.getByRole('button', { name: 'Add Proposal' })).toHaveClass('MuiButton-outlined')
    // What needs a site says so, on hover and in the More menu. STF Credit Check doesn't need one.
    await userEvent.hover(adds.getByRole('button', { name: 'Add Proposal' }).parentElement!)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Add a site first.')
    const requests = await openRequests()
    expect(requests.getByRole('menuitem', { name: 'Design Request' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(requests.getByRole('menuitem', { name: 'Survey Request' })).toHaveAccessibleDescription(
      'Add a site first.',
    )
    expect(requests.getByRole('menuitem', { name: 'STF Credit Check' })).not.toHaveAttribute('aria-disabled')
    await userEvent.keyboard('{Escape}')
    const addSites = screen.getAllByRole('button', { name: 'Add Site' })
    expect(addSites).toHaveLength(2)
    expect(addSites.filter((b) => b.classList.contains('MuiButton-contained'))).toHaveLength(1)
    expect(await screen.findByRole('table', { name: 'Notes' })).toHaveTextContent(
      'Call back after the HOA meets.',
    )
  })

  it('creates the account with the Property step left blank', async () => {
    const form = await openForm()
    await fillCustomer(form)
    await form.press('Next')
    await form.press('Create Account')
    expect(await screen.findByRole('heading', { level: 1, name: 'Pat Sample' })).toBeInTheDocument()
    expect(screen.getByText('No sites yet. Add one to start a proposal.')).toBeInTheDocument()
  })

  it('asks for the address when the bill is filled in without one, or clears the property', async () => {
    const form = await openForm()
    await fillCustomer(form)
    await form.press('Next')
    await form.type(/^Energy Bill/, '185')
    await form.press('Create Account')
    expect(await form.findByText(/^Add the address to keep this property/)).toBeInTheDocument()
    expect(form.getByText('Enter the street address')).toBeInTheDocument()
    await form.press('Clear Property')
    expect(form.getByRole('textbox', { name: /^Energy Bill/ })).toHaveValue('')
    expect(form.queryByText('Enter the street address')).not.toBeInTheDocument()
    await form.press('Create Account')
    expect(await screen.findByRole('heading', { level: 1, name: 'Pat Sample' })).toBeInTheDocument()
    expect(screen.getByText('No sites yet. Add one to start a proposal.')).toBeInTheDocument()
  })

  it('keeps the notes as the first note, and takes another rep', async () => {
    const form = await openForm()
    await fillCustomer(form)
    await form.type(/^Notes/, 'Wants a quote before summer.')
    await userEvent.click(form.getByRole('button', { name: 'Change Rep' }))
    await userEvent.click(form.getByRole('combobox', { name: /^Account Rep/ }))
    const options = await screen.findAllByRole('option')
    const rep = options.find((o) => o.getAttribute('aria-selected') !== 'true')!.textContent!
    await userEvent.click(options.find((o) => o.textContent === rep)!)
    await form.press('Next')
    await fillAddress(form)
    await form.press('Create Account')

    expect(await screen.findByRole('heading', { level: 1, name: 'Pat Sample' })).toBeInTheDocument()
    expect(within(screen.getByLabelText('Account facts')).getByText(rep)).toBeInTheDocument()
    await userEvent.click(accountLink('Notes'))
    expect(await screen.findByRole('table', { name: 'Notes' })).toHaveTextContent(
      'Wants a quote before summer.',
    )
  })

  it('marks what is missing on each step, and Back keeps the answers', async () => {
    const form = await openForm()
    await form.press('Next')
    expect(await form.findByText("Enter the customer's full legal name")).toBeInTheDocument()
    await waitFor(() => expect(form.getByRole('textbox', { name: /^Legal Name/ })).toHaveFocus())
    await fillCustomer(form)
    await form.press('Next')
    // A property that's started needs the rest of its address.
    await form.type(/^Zip/, '85282')
    await form.press('Create Account')
    expect(await form.findByText('Enter the street address')).toBeInTheDocument()
    expect(form.getByText('Enter the city')).toBeInTheDocument()
    expect(form.queryByText(/^Add the address to keep/)).not.toBeInTheDocument()
    expect(form.queryByText('Pick a rate plan')).not.toBeInTheDocument()
    await form.press('Back')
    expect(form.getByRole('textbox', { name: /^Legal Name/ })).toHaveValue('Pat Sample')
    // The step line goes back to a step already reached.
    await userEvent.click(form.getByRole('tab', { name: 'Property (Optional)' }))
    expect(form.getByRole('textbox', { name: /^Address/ })).toBeInTheDocument()
  })

  it('warns when the email or a phone is already on an account', async () => {
    const form = await openForm()
    const [existing] = (await import('../../mocks/data/dealer')).accounts
    await form.type(/^Email/, existing.email)
    const warning = await form.findByRole('alert')
    expect(warning).toHaveTextContent(`${existing.name} (account ${existing.accountNumber}) has this email`)
    expect(within(warning).getByRole('link', { name: 'Open Account' })).toHaveAttribute(
      'href',
      `/accounts/${existing.accountNumber}/details`,
    )
  })

  it('puts SMS beside each number, and moves primary when that phone is removed', async () => {
    const form = await openForm()
    const only = within(form.getByRole('group', { name: 'Phone' }))
    expect(only.getByRole('checkbox', { name: 'SMS Opt-In' })).toBeInTheDocument()
    await form.press('Add Phone')
    const second = within(form.getByRole('group', { name: 'Phone 2' }))
    expect(second.getByRole('combobox', { name: /^Phone Type/ })).toHaveTextContent('Cell 2')
    await userEvent.click(second.getByRole('radio', { name: 'Primary' }))
    await form.press('Remove phone 2')
    await form.press('Add Phone')
    const first = within(form.getByRole('group', { name: 'Phone 1' }))
    expect(first.getByRole('radio', { name: 'Primary' })).toBeChecked()
  })

  it('adds CC and BCC one at a time beside Add Phone, and takes each away again', async () => {
    const form = await openForm()
    await form.press('Add BCC')
    expect(form.queryByRole('textbox', { name: /^CC/ })).not.toBeInTheDocument()
    expect(form.getByRole('button', { name: 'Add CC' })).toBeInTheDocument()
    await form.press('Add CC')
    await form.type(/^CC/, 'office@example.com')
    await form.press('Remove CC')
    expect(form.queryByRole('textbox', { name: /^CC/ })).not.toBeInTheDocument()
    expect(form.getByRole('textbox', { name: /^BCC/ })).toBeInTheDocument()
    await form.press('Add CC')
    expect(form.getByRole('textbox', { name: /^CC/ })).toHaveValue('')
  })

  it('keeps the unit and the usage period with the property', async () => {
    const form = await openForm()
    await fillCustomer(form)
    await form.press('Next')
    await fillAddress(form)
    await form.type(/^Unit #/, '2B')
    await form.press('Annual')
    expect(form.getByRole('button', { name: 'Annual' })).toHaveAttribute('aria-pressed', 'true')
    await form.press('Create Account')
    expect(await screen.findByRole('heading', { level: 1, name: 'Pat Sample' })).toBeInTheDocument()
    expect(await screen.findByRole('textbox', { name: /^Unit #/ })).toHaveValue('2B')
  })

  it('searches for who referred them, without a full list', async () => {
    const form = await openForm()
    await form.pick(/^Source/, 'Referral')
    const who = await form.findByRole('combobox', { name: /^Referred By/ })
    await userEvent.click(who)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await userEvent.keyboard('Marlow')
    await userEvent.click(await screen.findByRole('option', { name: 'Marlow Finch' }))
    expect(who).toHaveValue('Marlow Finch')
  })

  it("adds someone who isn't there yet, and keeps them under the account's Referrals", async () => {
    const form = await openForm()
    await fillCustomer(form)
    await form.pick(/^Source/, 'Referral')
    await userEvent.click(await form.findByRole('combobox', { name: /^Referred By/ }))
    await userEvent.keyboard('Quinn Example')
    await userEvent.click(await screen.findByRole('option', { name: 'Add “Quinn Example”' }))
    const add = within(await screen.findByRole('dialog', { name: 'Add Referrer' }))
    expect(add.getByRole('textbox', { name: /^Name/ })).toHaveValue('Quinn Example')
    await userEvent.type(add.getByRole('textbox', { name: /^Email/ }), 'quinn.example@example.com')
    await userEvent.click(add.getByRole('button', { name: 'Add Referrer' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Add Referrer' })).not.toBeInTheDocument(),
    )
    expect(form.getByRole('combobox', { name: /^Referred By/ })).toHaveValue('Quinn Example')
    await form.press('Create Account')
    expect(await screen.findByRole('heading', { level: 1, name: 'Pat Sample' })).toBeInTheDocument()
    const referrals = within(await screen.findByRole('table', { name: 'Referrals' }))
    expect(await referrals.findByText('Quinn Example')).toBeInTheDocument()
    expect(referrals.getByText('quinn.example@example.com')).toBeInTheDocument()
  })

  it('keeps the answers when saving fails', async () => {
    server.use(http.post('/api/accounts', () => new HttpResponse(null, { status: 500 })))
    const form = await openForm()
    await fillCustomer(form)
    await form.press('Next')
    await fillAddress(form)
    await form.press('Create Account')
    expect(await form.findByText(/Couldn't add the account/)).toBeInTheDocument()
    expect(form.getByRole('textbox', { name: /^Address/ })).toHaveValue('410 Palo Verde Ln')
  })
})
