import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Providers } from '../../app/providers'
import { accounts, sites } from '../../mocks/data/dealer'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { DesignRequestDialog } from './DesignRequestDialog'
import { pickRequest } from '../../test/accountRequests'

const site = sites[0]

function open(onSubmit = vi.fn(async () => {})) {
  const onClose = vi.fn()
  render(
    <Providers>
      <DesignRequestDialog customer="Avery Quinn" site={site} onSubmit={onSubmit} onClose={onClose} />
    </Providers>,
  )
  return { onSubmit, onClose }
}

const box = (group: RegExp, name: string) =>
  within(screen.getByRole('group', { name: group })).getByRole('checkbox', { name })
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Submit Request' }))

describe('Design Request', () => {
  it('starts like the live form and sends the answers', async () => {
    const { onSubmit } = open()
    expect(screen.getByRole('dialog', { name: 'Design Request' })).toHaveTextContent(site.address)
    expect(screen.getByRole('radio', { name: 'Solar + Battery' })).toBeChecked()
    await userEvent.type(screen.getByRole('textbox', { name: /^Panel Qty/ }), '24')
    await userEvent.click(box(/^Panel$/, 'REC'))
    await userEvent.type(screen.getByRole('textbox', { name: /^Additional Notes/ }), 'Two arrays')
    await submit()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      siteNumber: site.siteNumber,
      system: 'Solar + Battery',
      panels: ['Panasonic', 'REC'],
      panelQty: 24,
      desiredOffset: 100,
      inverters: ['Tesla'],
      batteries: ['Tesla'],
      batteryQty: null,
      expansionPackQty: null,
      batteryLocations: ['Outside'],
      mainService: site.mainService,
      notes: 'Two arrays',
      attachments: [],
    })
  })

  it('hides and leaves out what the system does not need', async () => {
    const { onSubmit } = open()
    await userEvent.click(screen.getByRole('radio', { name: 'Battery Only' }))
    await waitFor(() => expect(screen.queryByRole('textbox', { name: /^Panel Qty/ })).not.toBeInTheDocument())
    await userEvent.click(screen.getByRole('radio', { name: 'Solar Only' }))
    await waitFor(() =>
      expect(screen.queryByRole('textbox', { name: /^Battery Qty/ })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('textbox', { name: /^Panel Qty/ })).toBeInTheDocument()
    await submit()
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ system: 'Solar Only', batteries: [], batteryLocations: [] }),
    )
  })

  it('asks for expansion packs only with a Tesla battery', async () => {
    open()
    expect(screen.getByRole('textbox', { name: /^Expansion Pack Qty/ })).toBeInTheDocument()
    await userEvent.click(box(/^Battery\s*\*?$/, 'Enphase'))
    await userEvent.click(box(/^Battery\s*\*?$/, 'Tesla'))
    expect(screen.queryByRole('textbox', { name: /^Expansion Pack Qty/ })).not.toBeInTheDocument()
  })

  it('matches the breaker and busbar to the service rating', async () => {
    open()
    const pick = async (field: RegExp, option: string) => {
      await userEvent.click(screen.getByRole('combobox', { name: field }))
      await userEvent.click(await screen.findByRole('option', { name: option }))
    }
    await pick(/^Main Service Panel \(MSP\) Rating/, '600 AMP')
    expect(screen.getByRole('combobox', { name: /^Main Breaker/ })).toHaveTextContent('600 AMP')
    expect(screen.getByRole('combobox', { name: /^Busbar Rating/ })).toHaveTextContent('600 AMP')
    await pick(/^Main Breaker/, '175 AMP')
    expect(screen.getByRole('combobox', { name: /^Main Service Panel \(MSP\) Rating/ })).toHaveTextContent(
      '600 AMP',
    )
  })

  it('shows what to fix, and goes to the first field with a problem', async () => {
    const { onSubmit } = open()
    await userEvent.type(screen.getByRole('textbox', { name: /^Panel Qty/ }), 'lots')
    await userEvent.click(box(/^Battery\s*\*?$/, 'Tesla'))
    await submit()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('Pick at least one battery')).toBeInTheDocument()
    const qty = screen.getByRole('textbox', { name: /^Panel Qty/ })
    expect(qty).toHaveAccessibleDescription('Enter a whole number, like 24')
    await waitFor(() => expect(qty).toHaveFocus())
    await userEvent.clear(qty)
    expect(screen.queryByText('Enter a whole number, like 24')).not.toBeInTheDocument()
  })

  it('leaves out files it cannot take', async () => {
    open()
    const input = screen.getByLabelText(/^Attachments/, { selector: 'input' })
    const user = userEvent.setup({ applyAccept: false })
    await user.upload(input, [new File(['x'], 'roof.jpg'), new File(['x'], 'setup.exe')])
    expect(screen.getByRole('list', { name: 'Attached files' })).toHaveTextContent('roof.jpg')
    expect(screen.getByRole('list', { name: 'Attached files' })).not.toHaveTextContent('setup.exe')
    expect(screen.getByText(/setup.exe isn't a file type we can take/)).toBeInTheDocument()
  })

  it('asks before throwing away answers, and only then', async () => {
    const { onClose } = open()
    await userEvent.type(screen.getByRole('textbox', { name: /^Additional Notes/ }), 'Hi')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).not.toHaveBeenCalled()
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
  })

  it('closes straight away when nothing was changed', async () => {
    const { onClose } = open()
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('keeps the answers when sending fails', async () => {
    open(vi.fn(() => Promise.reject(new Error('offline'))))
    await userEvent.type(screen.getByRole('textbox', { name: /^Panel Qty/ }), '24')
    await submit()
    expect(await screen.findByText(/Couldn't send the request/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try Again' })).toBeEnabled()
    expect(screen.getByRole('textbox', { name: /^Panel Qty/ })).toHaveValue('24')
  })

  it('returns to the button that opened it after discarding', async () => {
    renderRoute(`/accounts/${accounts[0].accountNumber}/details`)
    // Focus goes back to the More button the form was opened from.
    const opener = await screen.findByRole('button', { name: 'More for this account' })
    await pickRequest('Design Request')
    await userEvent.click(screen.getByRole('radio', { name: 'Solar Only' }))
    await userEvent.keyboard('{Escape}')
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(opener).toHaveFocus()
  })

  it('opens for the site on screen, and the account shows it was sent', async () => {
    const account = accounts.find((a) => a.siteCount === 3)!
    const second = sites.filter((s) => s.accountNumber === account.accountNumber)[1]
    renderRoute(`/accounts/${account.accountNumber}/details?site=${second.siteNumber}`)
    await pickRequest('Design Request')
    expect(await screen.findByRole('dialog', { name: 'Design Request' })).toHaveTextContent(second.address)
    await submit()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText(`Design request sent for ${second.address.split(',')[0]}.`)).toBeInTheDocument()
    // It's in the site's Design Requests, where a click opens what was asked for.
    const requests = () => within(screen.getByRole('table', { name: 'Design Requests' }))
    const row = await requests().findByRole('button', { name: new RegExp(`^${second.siteNumber}-`) })
    expect(within(row.closest('tr')!).getByText('New')).toBeInTheDocument()
    await userEvent.click(row)
    const panel = within(await screen.findByRole('dialog', { name: 'Design Request' }))
    expect(await panel.findByRole('heading', { name: 'Request Form' })).toBeInTheDocument()
    expect(panel.queryByRole('link', { name: 'Open Site' })).not.toBeInTheDocument()
    await userEvent.click(panel.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await userEvent.click(accountLink('Activity Log'))
    expect(screen.getByRole('table', { name: 'Activity Log' })).toHaveTextContent(
      `Design request sent for site ${second.siteNumber}`,
    )
  })
})
