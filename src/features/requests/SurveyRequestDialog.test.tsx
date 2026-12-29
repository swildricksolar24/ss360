import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Providers } from '../../app/providers'
import { accounts, sites } from '../../mocks/data/dealer'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { SurveyRequestDialog } from './SurveyRequestDialog'
import { pickRequest } from '../../test/accountRequests'

const site = sites[0]

function open(onSubmit = vi.fn(async () => {})) {
  const onClose = vi.fn()
  render(
    <Providers>
      <SurveyRequestDialog customer="Avery Quinn" site={site} onSubmit={onSubmit} onClose={onClose} />
    </Providers>,
  )
  return { onSubmit, onClose }
}

const note = () => screen.getByRole('textbox', { name: /^Note/ })
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Submit Request' }))

describe('Site Survey Request', () => {
  it('sends the note and file names for the site', async () => {
    const { onSubmit } = open()
    expect(screen.getByRole('dialog', { name: 'Site Survey Request' })).toHaveTextContent(site.address)
    await userEvent.type(note(), 'Gate code needed ')
    await userEvent.upload(
      screen.getByLabelText(/^Attachments/, { selector: 'input' }),
      new File(['x'], 'roof.jpg'),
    )
    await submit()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      siteNumber: site.siteNumber,
      note: 'Gate code needed',
      attachments: ['roof.jpg'],
    })
  })

  it('needs nothing filled in, like the live form', async () => {
    const { onSubmit } = open()
    expect(screen.queryByText(/Indicates required field/)).not.toBeInTheDocument()
    await submit()
    expect(onSubmit).toHaveBeenCalledWith({ siteNumber: site.siteNumber, note: '', attachments: [] })
  })

  it('stops the note at 250 characters', async () => {
    open()
    await userEvent.click(note())
    await userEvent.paste('a'.repeat(300))
    expect(note()).toHaveValue('a'.repeat(250))
    expect(note()).toHaveAccessibleDescription('250 of 250 characters')
  })

  it('asks before throwing away a note, and only then', async () => {
    const { onClose } = open()
    await userEvent.type(note(), 'Hi')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Keep Editing' }))
    await waitFor(() => expect(screen.queryByText('Discard this form?')).not.toBeInTheDocument())
    expect(onClose).not.toHaveBeenCalled()
    await userEvent.clear(note())
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('keeps the note when sending fails', async () => {
    open(vi.fn(() => Promise.reject(new Error('offline'))))
    await userEvent.type(note(), 'Hi')
    await submit()
    expect(await screen.findByText(/Couldn't send the request/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try Again' })).toBeEnabled()
    expect(note()).toHaveValue('Hi')
  })

  it('opens for the site on screen, and the account shows it was sent', async () => {
    const account = accounts.find((a) => a.siteCount === 3)!
    const second = sites.filter((s) => s.accountNumber === account.accountNumber)[1]
    renderRoute(`/accounts/${account.accountNumber}/details?site=${second.siteNumber}`)
    await pickRequest('Survey Request')
    expect(await screen.findByRole('dialog', { name: 'Site Survey Request' })).toHaveTextContent(
      second.address,
    )
    await submit()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(
      screen.getByText(`Site survey request sent for ${second.address.split(',')[0]}.`),
    ).toBeInTheDocument()
    await userEvent.click(accountLink('Activity Log'))
    expect(screen.getByRole('table', { name: 'Activity Log' })).toHaveTextContent(
      `Site survey request sent for site ${second.siteNumber}`,
    )
  })
})
