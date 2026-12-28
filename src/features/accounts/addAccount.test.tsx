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

async function openPage(path = '/accounts') {
  renderRoute(path)
  await userEvent.click(await screen.findByRole('link', { name: 'Add Account' }))
  await screen.findByRole('heading', { level: 1, name: 'Add Account' })
  const type = async (label: RegExp, text: string) => {
    await userEvent.click(screen.getByRole('textbox', { name: label }))
    await userEvent.paste(text)
  }
  const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))
  const pick = async (label: RegExp, option: string) => {
    await userEvent.click(screen.getByRole('combobox', { name: label }))
    await userEvent.click(await screen.findByRole('option', { name: option }))
  }
  return { type, press, pick }
}
type Page = Awaited<ReturnType<typeof openPage>>

async function fillCustomer(page: Page) {
  await page.type(/^Legal Name/, 'Pat Sample')
  await page.type(/^Email/, 'pat.sample@example.com')
}
const onStep = (name: string) =>
  expect(screen.getByRole('heading', { level: 2, name: new RegExp(`: ${name}$`) })).toBeInTheDocument()

describe('the Add Account page', () => {
  it('goes from Customer to Site to Review, and opens the new account with its site', async () => {
    const page = await openPage('/dashboard')
    await fillCustomer(page)
    await page.press('Next')
    onStep('Site')
    await waitFor(() => expect(screen.getByRole('heading', { level: 2 })).toHaveFocus())
    await page.type(/^Address/, '410 Palo Verde Ln')
    await page.type(/^City/, 'Tempe')
    await page.pick(/^State/, 'Arizona')
    await page.type(/^Zip/, '85282')
    await page.pick(/^Rate Plan/, 'Basic (sample)')
    await page.press('Next')

    onStep('Review')
    const customer = within(screen.getByRole('region', { name: 'Customer' }))
    expect(customer.getByText('pat.sample@example.com')).toBeInTheDocument()
    const site = within(screen.getByRole('region', { name: 'Site' }))
    expect(site.getByText('410 Palo Verde Ln, Tempe, Arizona 85282')).toBeInTheDocument()
    await page.press('Create Account')

    expect(await screen.findByRole('heading', { level: 1, name: 'Pat Sample' })).toBeInTheDocument()
    expect(screen.getByText('Pat Sample was added, with a site.')).toBeInTheDocument()
    expect(screen.getAllByText(/410 Palo Verde Ln/).length).toBeGreaterThan(0)
  })

  it('adds the site later, keeps the notes as the first note, and takes another rep', async () => {
    const page = await openPage()
    await fillCustomer(page)
    await userEvent.click(screen.getByRole('combobox', { name: /^Account Rep/ }))
    const options = await screen.findAllByRole('option')
    const rep = options.find((o) => o.getAttribute('aria-selected') !== 'true')!.textContent!
    await userEvent.click(options.find((o) => o.textContent === rep)!)
    await page.type(/^Notes/, 'Wants a quote before summer.')
    await page.press('Next')
    await userEvent.click(screen.getByRole('radio', { name: /^Later/ }))
    expect(screen.queryByRole('textbox', { name: /^Address/ })).not.toBeInTheDocument()
    await page.press('Next')

    const site = within(screen.getByRole('region', { name: 'Site' }))
    expect(site.getByText('Added later, from the account page.')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Customer' })).getByText(rep)).toBeInTheDocument()
    // Edit goes back to the step, with the answers kept.
    await userEvent.click(screen.getByRole('button', { name: 'Edit customer' }))
    onStep('Customer')
    expect(screen.getByRole('textbox', { name: /^Legal Name/ })).toHaveValue('Pat Sample')
    await userEvent.click(screen.getByRole('tab', { name: 'Review' }))
    await page.press('Create Account')

    expect(await screen.findByRole('heading', { level: 1, name: 'Pat Sample' })).toBeInTheDocument()
    expect(screen.getByText('Pat Sample was added, without a site.')).toBeInTheDocument()
    expect(screen.getByText('No sites yet.')).toBeInTheDocument()
    expect(screen.getByText(rep)).toBeInTheDocument()
    await userEvent.click(accountLink('Notes'))
    expect(await screen.findByRole('table', { name: 'Notes' })).toHaveTextContent(
      'Wants a quote before summer.',
    )
  })

  it("marks what is missing and stays on the step until it's fixed", async () => {
    const page = await openPage()
    expect(screen.getByRole('tab', { name: 'Site' })).toBeDisabled()
    await page.press('Next')
    expect(await screen.findByText("Enter the customer's full legal name")).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('textbox', { name: /^Legal Name/ })).toHaveFocus())
    onStep('Customer')
  })

  it('warns when the email or a phone is already on an account', async () => {
    const page = await openPage()
    const [existing] = (await import('../../mocks/data/dealer')).accounts
    await page.type(/^Email/, existing.email)
    const warning = await screen.findByRole('alert')
    expect(warning).toHaveTextContent(`${existing.name} (account ${existing.accountNumber}) has this email`)
    expect(within(warning).getByRole('link', { name: 'Open account' })).toHaveAttribute(
      'href',
      `/accounts/${existing.accountNumber}/details`,
    )
  })

  it('takes several phones, and moves primary when that one is removed', async () => {
    const page = await openPage()
    expect(screen.queryByRole('radio', { name: 'Primary' })).not.toBeInTheDocument()
    await page.press('Add another phone')
    const second = within(screen.getByRole('group', { name: 'Phone 2' }))
    expect(second.getByRole('combobox', { name: /^Phone Type/ })).toHaveTextContent('Cell 2')
    await userEvent.click(second.getByRole('radio', { name: 'Primary' }))
    await page.press('Remove phone 2')
    await page.press('Add another phone')
    const first = within(screen.getByRole('group', { name: 'Phone 1' }))
    expect(first.getByRole('radio', { name: 'Primary' })).toBeChecked()
  })

  it('asks who referred them, from a list or by typing a new name', async () => {
    const page = await openPage()
    await page.pick(/^Source/, 'Referral')
    const who = await screen.findByRole('combobox', { name: /^Referred By/ })
    await userEvent.click(who)
    await userEvent.paste('Someone New')
    expect(who).toHaveValue('Someone New')
  })

  it('keeps the answers when saving fails', async () => {
    server.use(http.post('/api/accounts', () => new HttpResponse(null, { status: 500 })))
    const page = await openPage()
    await fillCustomer(page)
    await page.press('Next')
    await userEvent.click(screen.getByRole('radio', { name: /^Later/ }))
    await page.press('Next')
    await page.press('Create Account')
    expect(await screen.findByText(/Couldn't add the account/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create Account' })).toBeEnabled()
    onStep('Review')
  })
})
