import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { fileNameErrors } from '../../components/form'
import { accountDetail, accounts } from '../../mocks/data/dealer'
import { server } from '../../mocks/node'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { emptyPerson, personErrors } from './person'

// An account with notes, so a pinned one has something to stay above.
const detail = accounts.map((a) => accountDetail(a.accountNumber)!).find((d) => d.notes.length > 1)!
const { account } = detail
const other = accounts.find((a) => a !== account)!

/** Opens a tab and its form. */
async function openForm(tab: string, label: string) {
  renderRoute(`/accounts/${account.accountNumber}/${tab}`)
  await userEvent.click(await screen.findByRole('button', { name: label }, { timeout: 3000 }))
  return within(await screen.findByRole('dialog'))
}
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
const firstRow = (table: string) => within(screen.getByRole('table', { name: table })).getAllByRole('row')[1]
const count = (tab: string, total: number) =>
  expect(accountLink(new RegExp(`^${tab}\\D*${total}\\b`))).toBeInTheDocument()
/** What a form sends, instead of saving it. */
function catchSent(path: string) {
  const sent: unknown[] = []
  server.use(
    http.post(`/api/accounts/:accountNumber/${path}`, async ({ request }) => {
      sent.push(await request.json())
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return sent
}

describe('Add File', () => {
  const pdf = (name: string) => new File(['sample'], name, { type: 'application/pdf' })

  it('adds renamed files under Utility, and logs it', async () => {
    const form = await openForm('files', 'Add File')
    await userEvent.upload(form.getByLabelText(/^Files/), [pdf('scan1.pdf'), pdf('scan2.pdf')])
    const name = form.getByRole('textbox', { name: /^File name 1/ })
    await userEvent.clear(name)
    await userEvent.type(name, 'October bill')
    await userEvent.click(form.getByRole('checkbox', { name: 'Add all to Utility' }))
    await userEvent.click(form.getByRole('button', { name: 'Add 2 Files' }))
    await closed()
    expect(await screen.findByText('2 files added.')).toBeInTheDocument()
    const row = within(screen.getByRole('table', { name: 'Files' })).getByRole('row', {
      name: /October bill\.pdf/,
    })
    expect(row).toHaveTextContent('Utility')
    count('Files', detail.files.length + 2)
    await userEvent.click(accountLink('Activity Log'))
    expect(await screen.findByText('2 files added')).toBeInTheDocument()
  })

  it('needs a file, and a different name for each', async () => {
    const form = await openForm('files', 'Add File')
    await userEvent.click(form.getByRole('button', { name: 'Add File' }))
    expect(form.getByText('Choose at least one file')).toBeInTheDocument()
    expect(
      fileNameErrors([{ name: 'a.pdf' }, { name: 'A.pdf' }, { name: ' .pdf' }, { name: 'a.png' }]),
    ).toEqual({
      1: 'Another file has this name. Use a different one.',
      2: 'Enter a file name',
    })
  })
})

describe('Add Note', () => {
  it('keeps a pinned note above the others, however they are sorted', async () => {
    const form = await openForm('notes', 'Add Note')
    await userEvent.type(form.getByRole('textbox', { name: /^Note/ }), 'zz Gate code changed')
    await userEvent.click(form.getByRole('checkbox', { name: 'Pin Note' }))
    await userEvent.click(form.getByRole('checkbox', { name: 'DRM' }))
    await userEvent.click(form.getByRole('button', { name: 'Add Note' }))
    await closed()
    expect(await screen.findByText('Note added.')).toBeInTheDocument()
    count('Notes', detail.notes.length + 1)
    for (let clicks = 0; clicks < 2; clicks++) {
      expect(firstRow('Notes')).toHaveTextContent('zz Gate code changed')
      expect(within(firstRow('Notes')).getByTitle('Pinned')).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Note' }))
    }
    await userEvent.click(accountLink('Activity Log'))
    expect(await screen.findByText('Note added, DRM notified')).toBeInTheDocument()
  })

  it('needs a note, and keeps it when sending fails', async () => {
    server.use(http.post('/api/accounts/:accountNumber/notes', () => new HttpResponse(null, { status: 500 })))
    const form = await openForm('notes', 'Add Note')
    await userEvent.click(form.getByRole('button', { name: 'Add Note' }))
    expect(form.getByText('Write a note')).toBeInTheDocument()
    await userEvent.type(form.getByRole('textbox', { name: /^Note/ }), 'Call back Friday')
    await userEvent.click(form.getByRole('button', { name: 'Add Note' }))
    expect(await form.findByText(/^Couldn't add the note/)).toBeInTheDocument()
    expect(form.getByRole('textbox', { name: /^Note/ })).toHaveValue('Call back Friday')
  })
})

describe('Add Contact', () => {
  it('adds the contact to the table', async () => {
    const form = await openForm('contacts', 'Add Contact')
    await userEvent.type(form.getByRole('textbox', { name: /^Legal Name/ }), 'Pat Sample')
    await userEvent.type(form.getByRole('textbox', { name: /^Email/ }), 'pat.sample@example.com')
    await userEvent.type(form.getByRole('textbox', { name: /^Phone/ }), '6025550142')
    await userEvent.click(form.getByRole('button', { name: 'Add Contact' }))
    await closed()
    expect(await screen.findByText('Pat Sample was added to contacts.')).toBeInTheDocument()
    expect(firstRow('Contacts')).toHaveTextContent(/Pat Sample.*pat\.sample@example\.com.*\(602\) 555-0142/)
    count('Contacts', detail.contacts.length + 1)
  })

  it('sends every answer, and only needs a name and an email', async () => {
    const sent = catchSent('contacts')
    const form = await openForm('contacts', 'Add Contact')
    await userEvent.click(form.getByRole('button', { name: 'Add Contact' }))
    expect(form.getByText('Enter their full legal name')).toBeInTheDocument()
    expect(form.getByText('Enter their email')).toBeInTheDocument()
    await userEvent.type(form.getByRole('textbox', { name: /^Legal Name/ }), 'Pat Sample')
    await userEvent.type(form.getByRole('textbox', { name: /^Email/ }), 'pat.sample@example.com')
    await userEvent.click(form.getByRole('combobox', { name: /^Role/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Agent' }))
    await userEvent.type(form.getByRole('textbox', { name: /^Contact Notes/ }), 'Mornings only')
    await userEvent.click(form.getByRole('checkbox', { name: 'This is a business account' }))
    await userEvent.type(form.getByRole('textbox', { name: /^Company/ }), 'Sample LLC')
    await userEvent.click(form.getByRole('button', { name: 'Add Contact' }))
    await closed()
    expect(sent).toEqual([
      {
        name: 'Pat Sample',
        email: 'pat.sample@example.com',
        cc: [],
        bcc: [],
        phones: [],
        company: 'Sample LLC',
        title: null,
        role: 'Agent',
        notes: 'Mornings only',
      },
    ])
  })
})

describe('Add Referral', () => {
  it("won't take an email someone already has, then adds the referral", async () => {
    const form = await openForm('referrals', 'Add Referral')
    const email = form.getByRole('textbox', { name: /^Email/ })
    await userEvent.type(form.getByRole('textbox', { name: /^Legal Name/ }), 'Pat Sample')
    await userEvent.type(email, other.email.toUpperCase())
    await userEvent.click(form.getByRole('button', { name: 'Add Referral' }))
    expect(form.getByText(/^This email is already in use/)).toBeInTheDocument()
    await userEvent.clear(email)
    await userEvent.type(email, 'pat.sample@example.com')
    await userEvent.click(form.getByRole('combobox', { name: /^Relation/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Mother' }))
    await userEvent.click(form.getByRole('button', { name: 'Add Referral' }))
    await closed()
    expect(await screen.findByText('Pat Sample was added to referrals.')).toBeInTheDocument()
    expect(firstRow('Referrals')).toHaveTextContent(/Pat Sample.*Mother/)
    count('Referrals', detail.referrals.length + 1)
  })
})

it('takes up to 10 emails in CC, as on live', () => {
  const emails = (n: number) => Array.from({ length: n }, (_, i) => `a${i}@example.com`).join(', ')
  const filled = { ...emptyPerson, name: 'Pat Sample', email: 'pat.sample@example.com' }
  expect(personErrors({ ...filled, cc: emails(10) })).toEqual({})
  expect(personErrors({ ...filled, cc: emails(11) })).toEqual({ cc: 'Use up to 10 emails.' })
})
