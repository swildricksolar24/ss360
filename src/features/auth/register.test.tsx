import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { sampleRegistration } from '../../mocks/data/auth'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'
import { emptyRegistration, registrationProblems } from './registration'

const submit = () => userEvent.click(screen.getByRole('button', { name: 'Submit application' }))

async function choose(label: string, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: label }))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

async function fillRequired() {
  const r = sampleRegistration
  for (const [label, value] of [
    ['Company name', r.companyName],
    ['Address line 1', r.address],
    ['City', r.city],
    ['ZIP code', r.zip],
    ['EIN', r.ein],
    ['First name', r.firstName],
    ['Last name', r.lastName],
    ['Phone', r.phone],
  ]) {
    await userEvent.click(screen.getByRole('textbox', { name: label }))
    await userEvent.paste(value)
  }
  await choose('State', r.state)
  await choose('Registration state', r.registrationState)
}

describe('register for an account', () => {
  it('goes from the login form to a sent application and back', async () => {
    let sent: unknown
    server.use(
      http.post('/api/auth/register', async ({ request }) => {
        sent = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { router } = renderRoute('/login')
    await userEvent.type(screen.getByLabelText('Email'), sampleRegistration.email)
    await userEvent.click(screen.getByRole('link', { name: 'Register for an account' }))
    await screen.findByRole('heading', { level: 1, name: 'Register for an account' })
    expect(router.state.location.pathname).toBe('/register')
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveValue(sampleRegistration.email)

    await fillRequired()
    await submit()
    expect(await screen.findByRole('heading', { level: 1, name: 'Application sent' })).toHaveFocus()
    expect(sent).toMatchObject({
      companyName: sampleRegistration.companyName,
      state: sampleRegistration.state,
      email: sampleRegistration.email,
    })
    await userEvent.click(screen.getByRole('link', { name: 'Back to sign in' }))
    expect(await screen.findByLabelText('Email')).toHaveValue(sampleRegistration.email)
  }, 20_000)

  it('points out what is missing, starting with the first field, and clears it once fixed', async () => {
    renderRoute('/register')
    await submit()
    const company = screen.getByRole('textbox', { name: 'Company name' })
    expect(company).toHaveFocus()
    expect(company).toHaveAccessibleDescription('Enter your company name')
    expect(screen.getAllByText('Choose a state')).toHaveLength(2)
    await userEvent.type(company, 'S')
    expect(screen.queryByText('Enter your company name')).not.toBeInTheDocument()
    expect(screen.getByText('Enter the city')).toBeInTheDocument()
  })
})

describe('registration checks', () => {
  it('needs the same 11 fields as the live form', () => {
    expect(Object.keys(registrationProblems(emptyRegistration))).toEqual([
      'companyName',
      'address',
      'city',
      'state',
      'zip',
      'ein',
      'registrationState',
      'firstName',
      'lastName',
      'email',
      'phone',
    ])
    expect(registrationProblems(sampleRegistration)).toEqual({})
  })

  it('checks the format of the ZIP code, EIN, email and phone', () => {
    const wrong = { ...sampleRegistration, zip: '850', ein: '12-34', email: 'dana', phone: '555-0100' }
    expect(Object.keys(registrationProblems(wrong))).toEqual(['zip', 'ein', 'email', 'phone'])
  })
})
