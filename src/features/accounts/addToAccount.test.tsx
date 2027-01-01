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
/** Opens a form on the page already showing. */
async function openFormHere(label: string) {
  await userEvent.click(await screen.findByRole('button', { name: label }, { timeout: 3000 }))
  await screen.findByRole('dialog')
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
      // Adding files answers with them as they were saved. The page only waits for the answer.
      return HttpResponse.json([], { status: 201 })
    }),
  )
  return sent
}

describe('Add File', () => {
  const pdf = (name: string) => new File(['sample'], name, { type: 'application/pdf' })
  const fileRow = (name: string) =>
    within(screen.getByRole('table', { name: 'Files' })).getByRole('row', { name: new RegExp(name) })

  it('renames and removes files, files the ticked ones under Utility, and logs it', async () => {
    const form = await openForm('files', 'Add File')
    await userEvent.upload(form.getByLabelText(/^Files/), [
      pdf('scan1.pdf'),
      pdf('scan2.pdf'),
      pdf('extra.pdf'),
    ])
    await userEvent.click(form.getByRole('button', { name: 'Remove extra.pdf' }))
    const name = form.getByRole('textbox', { name: /^File name 1/ })
    await userEvent.clear(name)
    await userEvent.type(name, 'October bill')
    expect(form.getByRole('button', { name: 'Apply to Utility' })).toBeDisabled()
    await userEvent.click(form.getByRole('checkbox', { name: 'Select October bill.pdf' }))
    await userEvent.click(form.getByRole('button', { name: 'Apply to Utility' }))
    expect(form.getAllByText('Utility')).toHaveLength(1)
    await userEvent.click(form.getByRole('button', { name: 'Add 2 Files' }))
    await closed()
    expect(await screen.findByText('2 files added.')).toBeInTheDocument()
    expect(fileRow('October bill\\.pdf')).toHaveTextContent('Utility')
    expect(fileRow('scan2\\.pdf')).toHaveTextContent('Other')
    count('Files', detail.files.length + 2)
    await userEvent.click(accountLink('Activity Log'))
    expect(await screen.findByText('2 files added')).toBeInTheDocument()
  })

  it('ticks all at once, and takes ticked files back out of Utility', async () => {
    const sent = catchSent('files')
    const form = await openForm('files', 'Add File')
    await userEvent.upload(form.getByLabelText(/^Files/), [pdf('a.pdf'), pdf('b.pdf')])
    await userEvent.click(form.getByRole('checkbox', { name: 'Select all' }))
    expect(form.getByText('2 of 2 selected')).toBeInTheDocument()
    await userEvent.click(form.getByRole('button', { name: 'Apply to Utility' }))
    await userEvent.click(form.getByRole('checkbox', { name: 'Select b.pdf' }))
    await userEvent.click(form.getByRole('button', { name: 'Remove from Utility' }))
    await userEvent.click(form.getByRole('button', { name: 'Add 2 Files' }))
    await closed()
    expect(sent).toEqual([
      expect.objectContaining({
        files: [
          { name: 'a.pdf', utility: true },
          { name: 'b.pdf', utility: false },
        ],
      }),
    ])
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

describe('A file', () => {
  const newestFirst = [...detail.files].sort((x, y) => y.date.localeCompare(x.date))
  async function openFile(name: string) {
    renderRoute(`/accounts/${account.accountNumber}/files`)
    const table = within(await screen.findByRole('table', { name: 'Files' }, { timeout: 3000 }))
    await userEvent.click(table.getByRole('button', { name }))
    return within(await screen.findByRole('dialog', { name }))
  }

  it('shows large, with details only when asked, and steps to the next file', async () => {
    const [first, second] = newestFirst
    const viewer = await openFile(first.name)
    expect(viewer.getByRole('img', { name: `Preview of ${first.name}` })).toBeInTheDocument()
    for (const tool of ['Rename', 'Share', 'Print', 'Download', 'Expand'])
      expect(viewer.getByRole('button', { name: tool })).toBeInTheDocument()
    expect(viewer.queryByText('File Type')).not.toBeInTheDocument()
    await userEvent.click(viewer.getByRole('button', { name: 'Details' }))
    expect(viewer.getByRole('region', { name: 'Details' })).toHaveTextContent('File Type')
    await userEvent.click(viewer.getByRole('button', { name: 'Expand' }))
    expect(viewer.getByRole('button', { name: 'Exit full screen' })).toBeInTheDocument()
    expect(viewer.getByRole('button', { name: 'Previous file' })).toBeDisabled()
    await userEvent.click(viewer.getByRole('button', { name: 'Next file' }))
    expect(await screen.findByRole('dialog', { name: second.name })).toBeInTheDocument()
    await userEvent.keyboard('{ArrowLeft}')
    expect(await screen.findByRole('dialog', { name: first.name })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    await closed()
  })

  it('is renamed, keeping its file type, and deleted after asking', async () => {
    const file = newestFirst[0]
    const viewer = await openFile(file.name)
    await userEvent.click(viewer.getByRole('button', { name: 'Rename' }))
    const name = viewer.getByRole('textbox', { name: /^File Name/ })
    await userEvent.clear(name)
    await userEvent.type(name, 'Bill from October{Enter}')
    const renamed = within(await screen.findByRole('dialog', { name: 'Bill from October.pdf' }))
    await userEvent.click(renamed.getByRole('button', { name: 'Delete' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Delete File' }))
    await closed()
    count('Files', detail.files.length - 1)
  })
})

describe('Add Note', () => {
  it('pins a note above the others, however they are sorted, and notifies who was picked', async () => {
    const form = await openForm('notes', 'Add Note')
    await userEvent.type(form.getByRole('textbox', { name: /^Note/ }), 'zz Gate code changed')
    await userEvent.click(form.getByRole('checkbox', { name: 'Pin it to the top of the notes' }))
    const installer = form.getByRole('button', { name: 'Installer' })
    await userEvent.click(installer)
    expect(installer).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(form.getByRole('button', { name: 'DRM' }))
    await userEvent.click(form.getByRole('button', { name: 'Add Note' }))
    await closed()
    for (let clicks = 0; clicks < 2; clicks++) {
      expect(firstRow('Notes')).toHaveTextContent('zz Gate code changed')
      expect(within(firstRow('Notes')).getByTitle('Pinned')).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Note' }))
    }
    await userEvent.click(accountLink('Activity Log'))
    expect(await screen.findByText('Note added, Installer, DRM notified')).toBeInTheDocument()
  })

  it('adds a note that pops up the next time the account opens', async () => {
    const form = await openForm('notes', 'Add Note')
    await userEvent.type(form.getByRole('textbox', { name: /^Note/ }), 'Gate code changed to 7781')
    await userEvent.click(
      form.getByRole('checkbox', { name: 'Pop-up: show it each time I open this account' }),
    )
    await userEvent.click(form.getByRole('button', { name: 'Add Note' }))
    await closed()
    expect(await screen.findByText('Note added.')).toBeInTheDocument()
    count('Notes', detail.notes.length + 1)
    // Moving around inside the account doesn't show it again.
    await userEvent.click(accountLink('Activity Log'))
    expect(await screen.findByText('Note added')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows pop-up notes once on opening the account', async () => {
    const { router } = renderRoute(`/accounts/${account.accountNumber}/notes`)
    await openFormHere('Add Note')
    const form = within(screen.getByRole('dialog'))
    await userEvent.type(form.getByRole('textbox', { name: /^Note/ }), 'Dog in the yard')
    await userEvent.click(form.getByRole('checkbox', { name: /^Pop-up/ }))
    await userEvent.click(form.getByRole('button', { name: 'Add Note' }))
    await closed()
    await router.navigate('/accounts')
    await screen.findByRole('heading', { level: 1, name: 'Accounts' })
    await new Promise((done) => setTimeout(done, 10))
    await router.navigate(`/accounts/${account.accountNumber}/details`)
    const popup = within(await screen.findByRole('dialog', { name: 'Note to Remember' }, { timeout: 3000 }))
    expect(popup.getByText('Dog in the yard')).toBeInTheDocument()
    await userEvent.click(popup.getByRole('button', { name: 'Got It' }))
    await closed()
  })

  it('needs a note, and keeps it when sending fails', async () => {
    server.use(http.post('/api/accounts/:accountNumber/notes', () => new HttpResponse(null, { status: 500 })))
    const form = await openForm('notes', 'Add Note')
    await userEvent.click(form.getByRole('button', { name: 'Add Note' }))
    expect(form.getByText('Write the note first.')).toBeInTheDocument()
    await userEvent.type(form.getByRole('textbox', { name: /^Note/ }), 'Call back Friday')
    await userEvent.click(form.getByRole('button', { name: 'Add Note' }))
    expect(await form.findByText(/^Couldn't add the note/)).toBeInTheDocument()
    expect(form.getByRole('textbox', { name: /^Note/ })).toHaveValue('Call back Friday')
  })
})

describe('A note', () => {
  const notesNow = () => within(screen.getByRole('table', { name: 'Notes' }))

  it('opens ready to change for its writer, read only for anyone else, and steps through the notes', async () => {
    renderRoute(`/accounts/${account.accountNumber}/notes`)
    await openFormHere('Add Note')
    const form = within(screen.getByRole('dialog'))
    await userEvent.type(form.getByRole('textbox', { name: /^Note/ }), 'Mine to change')
    await userEvent.click(form.getByRole('button', { name: 'Add Note' }))
    await closed()
    // Found before the window opens: it hides the page from the tests' view.
    const table = notesNow()
    await userEvent.click(table.getByRole('button', { name: 'Mine to change' }))
    const note = within(await screen.findByRole('dialog', { name: 'General Note' }))
    // Your own note: already a form, nothing to press first.
    const text = note.getByRole('textbox', { name: /^Note/ })
    expect(text).toHaveValue('Mine to change')
    expect(note.getByRole('button', { name: 'Previous note' })).toBeDisabled()
    // Someone else's note: read only, with no Delete.
    await userEvent.click(note.getByRole('button', { name: 'Next note' }))
    await waitFor(() => expect(note.queryByRole('textbox', { name: /^Note/ })).not.toBeInTheDocument())
    expect(note.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
    expect(note.getByText(/Only the writer can change it/)).toBeInTheDocument()
    await userEvent.keyboard('{ArrowLeft}')
    const mine = await note.findByRole('textbox', { name: /^Note/ })
    await userEvent.clear(mine)
    await userEvent.type(mine, 'Changed by me')
    // With changes to save, the arrows wait.
    expect(note.getByRole('button', { name: 'Next note' })).toBeDisabled()
    await userEvent.click(note.getByRole('checkbox', { name: /^Pop-up/ }))
    await userEvent.click(note.getByRole('button', { name: 'Save' }))
    expect(await table.findByText('Changed by me')).toBeInTheDocument()
    expect(await note.findByRole('button', { name: 'Done' })).toBeInTheDocument()
    await userEvent.click(note.getByRole('button', { name: 'Delete' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Note' }))
    await closed()
    count('Notes', detail.notes.length)
  })

  it("won't let the server change someone else's note", async () => {
    const theirs = detail.notes[0]
    const response = await fetch(`/api/accounts/${account.accountNumber}/notes/${theirs.id}`, {
      method: 'DELETE',
    })
    expect(response.status).toBe(403)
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
