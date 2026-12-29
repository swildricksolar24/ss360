import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ProjectDetails } from '../../api/types'
import { accountDetail } from '../../mocks/data/dealer'
import { server } from '../../mocks/node'
import { accountLink, pickSite } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'

/** Marlow Finch's second site: 6042 Agave Trl, Mesa, AZ 85205. */
const siteNumber = '130-0030-02'
const form = `/accounts/C1000130/details?site=${siteNumber}&edit=true`

const box = (name: RegExp) => screen.getByRole('textbox', { name })
const list = (name: RegExp) => screen.getByRole('combobox', { name })
const button = (name: string) => screen.getByRole('button', { name })
async function open(path = form) {
  const view = renderRoute(path)
  await screen.findByRole('form', { name: 'Project Details' })
  await waitFor(() => expect(list(/^Utility/)).toHaveTextContent('Salt River Project'))
  return view
}
async function retype(field: RegExp, value: string) {
  await userEvent.clear(box(field))
  await userEvent.click(box(field))
  if (value) await userEvent.paste(value)
}
async function pick(field: RegExp, option: string) {
  await userEvent.click(list(field))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}
/** Keeps what the form saves, and lets it through to the fake API. */
function watchSaves() {
  const saved: ProjectDetails[] = []
  server.use(
    http.put('/api/accounts/:account/sites/:site/details', async ({ request }) => {
      saved.push((await request.clone().json()) as ProjectDetails)
    }),
  )
  return saved
}

describe('Project Details', () => {
  it('is open to edit on the account page, with what is on file for the site', async () => {
    renderRoute(`/accounts/C1000130/details?site=${siteNumber}`)
    const form = within(await screen.findByRole('form', { name: 'Project Details' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Marlow Finch' })).toBeInTheDocument()
    const cards = form.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(cards).toEqual(['Address', 'Utility', 'Main Service', 'Install Agreement', 'Utility Packet'])
    // A red asterisk alone marks what's needed: no "(optional)", and no note about the asterisk.
    expect(form.queryByText('(optional)')).not.toBeInTheDocument()
    expect(form.queryByText(/Indicates required field/)).not.toBeInTheDocument()
    expect(form.queryByRole('combobox', { name: /^Install Type/ })).not.toBeInTheDocument()
    expect(form.queryByText(/HOA/)).not.toBeInTheDocument()
    expect(list(/^Main Service Panel \(MSP\) Rating/)).toBeRequired()
    expect(form.queryByRole('link', { name: /^Edit/ })).not.toBeInTheDocument()
    expect(box(/^Address/)).toHaveValue('6042 Agave Trl')
    expect(box(/^City/)).toHaveValue('Mesa')
    expect(list(/^State/)).toHaveTextContent('Arizona')
    expect(box(/^Zip/)).toHaveValue('85205')
    expect(list(/^Site Type/)).toHaveTextContent('Residential')
    await waitFor(() => expect(list(/^Utility/)).toHaveTextContent('Salt River Project'))
    expect(box(/^Usage/)).toHaveValue('11800')
    expect(list(/^Busbar Rating/)).toHaveTextContent('225 AMP')
    // Nothing to save until something changes; Cancel puts it back.
    expect(screen.queryByRole('button', { name: 'Save Changes' })).not.toBeInTheDocument()
    await retype(/^Meter #/, 'M-1')
    expect(button('Save Changes')).toBeEnabled()
    await userEvent.click(button('Cancel'))
    expect(box(/^Meter #/)).toHaveValue('')
    expect(screen.queryByRole('button', { name: 'Save Changes' })).not.toBeInTheDocument()
  })

  it('saves, then shows the changes in the same cards', async () => {
    const saved = watchSaves()
    const { router } = await open()
    await retype(/^Address/, '77 Copper Ridge Ave')
    await userEvent.click(screen.getByRole('radio', { name: 'Monthly' }))
    await retype(/^Usage/, '1,000')
    await pick(/^Main Service Panel \(MSP\) Rating/, '400 AMP')
    // The primary contact signs the agreement from the start; one more can be added.
    const agreement = within(screen.getByRole('region', { name: 'Install Agreement' }))
    expect(agreement.getByText('marlow.finch@example.com')).toBeInTheDocument()
    await userEvent.click(agreement.getByRole('button', { name: 'Add Signee' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Hollis Finch/ }))
    await userEvent.click(
      agreement.getByRole('checkbox', { name: 'Auto Send Document Upon Customer Acceptance' }),
    )
    await userEvent.click(button('Save Changes'))

    expect(
      await screen.findByText('Project details saved.', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/accounts/C1000130/details')
    expect(router.state.location.search).toBe(`?site=${siteNumber}&edit=true`)
    // Still open, with nothing left to save.
    expect(screen.queryByRole('button', { name: 'Save Changes' })).not.toBeInTheDocument()
    expect(saved[0]).toMatchObject({
      address: '77 Copper Ridge Ave',
      usagePeriod: 'Monthly',
      usageKwh: 1000,
      mainService: { serviceRating: 400, mainBreaker: 400, busbarRating: 400 },
      installationAgreement: {
        signeeEmails: ['marlow.finch@example.com', 'hollis.finch@example.com'],
        autoSend: false,
      },
      utilityPacket: { signeeEmails: ['marlow.finch@example.com'], autoSend: true },
    })
    expect(box(/^Address/)).toHaveValue('77 Copper Ridge Ave')
    expect(list(/^Main Service Panel \(MSP\) Rating/)).toHaveTextContent('400 AMP')
    // The account menu says the agreement card is filled in now.
    expect(accountLink('Install Agreement')).toHaveAccessibleName('Install Agreement, complete')
    await userEvent.click(accountLink('Activity Log'))
    expect(await screen.findByRole('table', { name: 'Activity Log' })).toHaveTextContent(
      `Project details updated for site ${siteNumber}`,
    )

    // Coming back to the site shows what was saved.
    await pickSite(/3318 Cholla St/)
    await pickSite(/77 Copper Ridge Ave/)
    await waitFor(() => expect(box(/^Address/)).toHaveValue('77 Copper Ridge Ave'))
    expect(list(/^Main Service Panel \(MSP\) Rating/)).toHaveTextContent('400 AMP')
  })

  it('changes the site between Residential and Commercial', async () => {
    const saved = watchSaves()
    await open()
    expect(screen.queryByRole('textbox', { name: /^Site Company Name/ })).not.toBeInTheDocument()
    await pick(/^Site Type/, 'Commercial')
    expect(box(/^Site Company Name/)).toBeRequired()
    await userEvent.click(button('Save Changes'))
    expect(screen.getByText("Enter the site's company name")).toBeInTheDocument()
    await retype(/^Site Company Name/, 'Sample Bakery LLC')
    await userEvent.click(button('Save Changes'))
    expect(
      await screen.findByText('Project details saved.', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(saved[0]).toMatchObject({ type: 'Commercial', companyName: 'Sample Bakery LLC' })
  })

  it('asks for the company on a commercial site only', async () => {
    const saved = watchSaves()
    const commercial = accountDetail('C1000101')!.sites.find((s) => s.type === 'Commercial')!
    const view = await open()
    expect(screen.queryByRole('textbox', { name: /^Site Company Name/ })).not.toBeInTheDocument()
    view.unmount()

    renderRoute(`/accounts/C1000101/details?site=${commercial.siteNumber}&edit=true`)
    expect(await screen.findByRole('textbox', { name: /^Site Company Name/ })).toBeInTheDocument()
    expect(box(/^Site Company Name/)).toBeRequired()
    expect(box(/^Site Company Name/)).toHaveValue(commercial.companyName)
    await waitFor(() => expect(list(/^Utility/)).toHaveTextContent(commercial.utility))
    if (!commercial.ratePlan) {
      await userEvent.click(list(/^Rate Plan/))
      await userEvent.click((await screen.findAllByRole('option'))[0])
    }
    await retype(/^Site Company Name/, '')
    await userEvent.click(button('Save Changes'))
    expect(screen.getByText("Enter the site's company name")).toBeInTheDocument()
    expect(saved).toHaveLength(0)

    await retype(/^Site Company Name/, 'Sample Bakery LLC')
    await userEvent.click(button('Save Changes'))
    expect(
      await screen.findByText('Project details saved.', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(saved[0].companyName).toBe('Sample Bakery LLC')
    expect(box(/^Site Company Name/)).toHaveValue('Sample Bakery LLC')
  })

  it('shows what to fix, and goes to the first field with a problem', async () => {
    const saved = watchSaves()
    await open()
    await retype(/^City/, '')
    await retype(/^Zip/, '852')
    await retype(/^Desired Offset/, 'lots')
    await userEvent.click(button('Save Changes'))
    expect(screen.getByText('Enter the city')).toBeInTheDocument()
    expect(box(/^Zip/)).toHaveAccessibleDescription('Enter a 5-digit ZIP code')
    expect(box(/^Desired Offset/)).toHaveAccessibleDescription('Enter a number, like 100')
    await waitFor(() => expect(box(/^City/)).toHaveFocus())
    expect(saved).toHaveLength(0)
  })

  it('picks the permit office from the address with Auto, or by hand without it', async () => {
    const saved = watchSaves()
    await open()
    const auto = screen.getByRole('checkbox', { name: 'Auto Select AHJ' })
    expect(auto).toBeChecked()
    expect(list(/^Authority Having Jurisdiction \(AHJ\)/)).toHaveTextContent('City of Mesa')
    await retype(/^City/, 'Tempe')
    await waitFor(() =>
      expect(list(/^Authority Having Jurisdiction \(AHJ\)/)).toHaveTextContent('City of Tempe'),
    )
    // Off, it keeps the office on screen.
    await userEvent.click(auto)
    expect(auto).not.toBeChecked()
    expect(list(/^Authority Having Jurisdiction \(AHJ\)/)).toHaveTextContent('City of Tempe')
    await userEvent.click(auto)
    // Picking one by hand turns Auto off, and it stays when the city changes.
    await pick(/^Authority Having Jurisdiction/, 'Maricopa County')
    expect(auto).not.toBeChecked()
    await retype(/^City/, 'Gilbert')
    await userEvent.click(list(/^Authority Having Jurisdiction \(AHJ\)/))
    expect(await screen.findByRole('option', { name: 'City of Gilbert' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Maricopa County' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{Escape}')
    await userEvent.click(button('Save Changes'))
    await screen.findByText('Project details saved.', undefined, { timeout: 5000 })
    expect(saved[0]).toMatchObject({ ahj: 'Maricopa County', autoSelectAhj: false })
  })

  it('picks the utility from the address with Auto, or by hand without it', async () => {
    const saved = watchSaves()
    await open()
    const auto = screen.getByRole('checkbox', { name: 'Auto Select Utility Company' })
    expect(auto).toBeChecked()
    expect(list(/^Utility/)).not.toHaveAccessibleDescription()
    // Picking one by hand turns Auto off.
    await pick(/^Utility/, 'Arizona Public Service Co')
    expect(auto).not.toBeChecked()
    await userEvent.click(list(/^Rate Plan/))
    await userEvent.click((await screen.findAllByRole('option'))[0])
    await userEvent.click(button('Save Changes'))
    await screen.findByText('Project details saved.', undefined, { timeout: 5000 })
    expect(saved[0]).toMatchObject({ utility: 'Arizona Public Service Co', autoSelectUtility: false })
    // Back on, it's the address's best match again.
    await userEvent.click(auto)
    expect(list(/^Utility/)).toHaveTextContent('Salt River Project')
  })

  it('adds up a year of bills month by month', async () => {
    const saved = watchSaves()
    await open()
    await userEvent.click(screen.getByRole('radio', { name: 'Detail' }))
    // Month by month, every number is typed in: there is no Auto Calculate.
    expect(screen.queryByRole('checkbox', { name: 'Auto Calculate usage' })).not.toBeInTheDocument()
    const table = await screen.findByRole('table', { name: 'Monthly usage' })
    expect(screen.queryByRole('textbox', { name: /^Energy Bill/ })).not.toBeInTheDocument()
    await retype(/^January On Peak kWh/, '300')
    await retype(/^January Off Peak kWh/, '700')
    await retype(/^January Bill/, '130')
    await retype(/^February STD kWh/, 'x')
    await userEvent.click(button('Save Changes'))
    expect(box(/^February STD kWh/)).toHaveAccessibleDescription(/Enter numbers only/)
    await waitFor(() => expect(box(/^February STD kWh/)).toHaveFocus())

    await retype(/^February STD kWh/, '1,000')
    await retype(/^February Bill/, '110')
    const total = within(table).getByRole('row', { name: /^Total/ })
    expect(total).toHaveTextContent('$240.00')
    expect(total).toHaveTextContent('2,000')
    expect(screen.getByText('$0.12')).toBeInTheDocument()
    await userEvent.click(button('Save Changes'))
    expect(
      await screen.findByText('Project details saved.', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(saved[0].usageKwh).toBeNull()
    expect(saved[0].monthlyUsage[0]).toEqual({
      onPeak: 300,
      offPeak: 700,
      standard: null,
      bill: 130,
      demandKw: null,
    })
  })

  it('works out the bill from the kWh and the kWh from the bill with Auto Calculate', async () => {
    const saved = watchSaves()
    await open()
    const auto = screen.getByRole('checkbox', { name: 'Auto Calculate usage' })
    expect(auto).toBeChecked()
    // At Salt River Project's sample average of $0.13 a kWh. No lines under the fields.
    await userEvent.click(screen.getByRole('radio', { name: 'Monthly' }))
    await retype(/^Energy Bill/, '130')
    expect(box(/^Usage/)).toHaveValue('1000')
    await retype(/^Usage/, '2000')
    expect(box(/^Energy Bill/)).toHaveValue('260.00')
    // Off, each is typed on its own.
    await userEvent.click(auto)
    await retype(/^Energy Bill/, '90')
    expect(box(/^Usage/)).toHaveValue('2000')
    await userEvent.click(button('Save Changes'))
    await screen.findByText('Project details saved.', undefined, { timeout: 5000 })
    expect(saved[0]).toMatchObject({ autoCalculate: false, energyBill: 90, usageKwh: 2000 })
  })

  it('has up to 2 sign the agreement, never none, and one person sign the packet', async () => {
    const saved = watchSaves()
    await open()
    const agreement = within(screen.getByRole('region', { name: 'Install Agreement' }))
    const signees = () => agreement.getAllByRole('listitem').map((li) => li.textContent)
    expect(signees()).toEqual([expect.stringMatching(/^Marlow Finch.*Primary contact/)])
    // The only signee can't be taken off: someone has to sign.
    expect(agreement.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument()
    // What live's info icon says is a click away.
    await userEvent.click(button('About Auto Send on the Install Agreement'))
    expect(await screen.findByText(/Either can be taken off/)).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(agreement.getByRole('button', { name: 'Add Signee' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Hollis Finch/ }))
    expect(signees()).toEqual([
      expect.stringMatching(/^Marlow Finch/),
      expect.stringMatching(/^Hollis Finch.*Co-owner/),
    ])
    // Two is as many as live takes.
    expect(agreement.queryByRole('button', { name: 'Add Signee' })).not.toBeInTheDocument()
    await userEvent.click(agreement.getByRole('button', { name: 'Remove Hollis Finch' }))
    expect(signees()).toHaveLength(1)

    // Someone new joins the account's contacts and signs.
    await userEvent.click(agreement.getByRole('button', { name: 'Add Signee' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Add a New Contact' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Add a New Contact' }))
    await userEvent.type(dialog.getByRole('textbox', { name: /^Name/ }), 'Rowan Sample')
    await userEvent.type(dialog.getByRole('textbox', { name: /^Email/ }), 'hollis.finch@example.com')
    await userEvent.click(dialog.getByRole('button', { name: 'Add Contact' }))
    expect(dialog.getByRole('textbox', { name: /^Email/ })).toHaveAccessibleDescription(
      "They're already on the account. Pick them instead.",
    )
    await userEvent.clear(dialog.getByRole('textbox', { name: /^Email/ }))
    await userEvent.type(dialog.getByRole('textbox', { name: /^Email/ }), 'rowan.sample@example.com')
    await userEvent.type(dialog.getByRole('textbox', { name: /^Title/ }), 'Spouse')
    await userEvent.click(dialog.getByRole('button', { name: 'Add Contact' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(signees()[1]).toMatch(/^Rowan Sample.*Spouse/)
    // With two, either can come off, the primary contact too.
    await userEvent.click(agreement.getByRole('button', { name: 'Remove Marlow Finch' }))
    expect(signees()).toEqual([expect.stringMatching(/^Rowan Sample/)])
    expect(
      await within(screen.getByRole('table', { name: 'Contacts' })).findByText('Rowan Sample'),
    ).toBeInTheDocument()

    // The packet has one signee, changed rather than added to.
    const packet = within(screen.getByRole('region', { name: 'Utility Packet' }))
    expect(packet.queryByRole('button', { name: 'Add Signee' })).not.toBeInTheDocument()
    await userEvent.click(packet.getByRole('button', { name: 'Change' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Emery Finch/ }))
    expect(packet.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      expect.stringMatching(/^Emery Finch/),
    ])
    await userEvent.click(button('Save Changes'))
    await screen.findByText('Project details saved.', undefined, { timeout: 5000 })
    expect(saved[0]).toMatchObject({
      installationAgreement: { signeeEmails: ['rowan.sample@example.com'] },
      utilityPacket: { signeeEmails: ['emery.finch@example.com'] },
    })
  })

  it("puts the site type first, and a commercial site's company before its name", async () => {
    await open()
    const comesBefore = (first: HTMLElement, second: HTMLElement) =>
      expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    comesBefore(list(/^Site Type/), box(/^Site Name/))
    await pick(/^Site Type/, 'Commercial')
    comesBefore(list(/^Site Type/), box(/^Site Company Name/))
    comesBefore(box(/^Site Company Name/), box(/^Site Name/))
    // No note about it: the red asterisk says it's needed.
    expect(box(/^Site Company Name/)).not.toHaveAccessibleDescription()
  })

  it('keeps the account and meter numbers apart, and leaves bill uploads to Files', async () => {
    await open()
    const utility = within(screen.getByRole('region', { name: 'Utility' }))
    expect(utility.getByRole('region', { name: 'Utility Account' })).toContainElement(box(/^Meter #/))
    expect(utility.queryByRole('region', { name: 'Utility Bills' })).not.toBeInTheDocument()
  })

  it('asks before leaving with changes: keep editing, or discard', async () => {
    const { router } = await open()
    await retype(/^Meter #/, 'M-1')
    await userEvent.click(screen.getByRole('link', { name: 'Proposals', current: false }))
    const question = await screen.findByRole('dialog', { name: 'Save your changes?' })
    await userEvent.click(within(question).getByRole('button', { name: 'Keep Editing' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(box(/^Meter #/)).toHaveValue('M-1')

    await userEvent.click(screen.getByRole('link', { name: 'Proposals', current: false }))
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/proposals'))
  })

  it('can save on the way out, and stays if something needs fixing', async () => {
    const saved = watchSaves()
    const { router } = await open()
    await retype(/^City/, '')
    await userEvent.click(screen.getByRole('link', { name: 'Orders' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Enter the city')).toBeInTheDocument()
    expect(router.state.location.search).toMatch(/edit=true$/)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await retype(/^City/, 'Tempe')
    await userEvent.click(screen.getByRole('link', { name: 'Orders' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/orders'))
    expect(saved).toHaveLength(1)
    expect(saved[0].city).toBe('Tempe')
  })

  it('leaves without asking when nothing changed', async () => {
    const { router } = await open()
    await userEvent.click(screen.getByRole('link', { name: 'Proposals', current: false }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/proposals'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the edits while moving around the page, and asks before another site takes them away', async () => {
    const { router } = await open()
    await retype(/^Meter #/, 'M-1')
    await userEvent.click(accountLink('Notes'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(box(/^Meter #/)).toHaveValue('M-1')
    await pickSite(/3318 Cholla St/)
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(router.state.location.search).toBe('?site=130-0030-01'))
    await waitFor(() => expect(box(/^Address/)).toHaveValue('3318 Cholla St'))
    expect(box(/^Meter #/)).toHaveValue('')
  })

  it('keeps the changes and offers to try again when saving fails', async () => {
    server.use(
      http.put('/api/accounts/:account/sites/:site/details', () => new HttpResponse(null, { status: 500 }), {
        once: true,
      }),
    )
    await open()
    await retype(/^Meter #/, 'M-1')
    await userEvent.click(button('Save Changes'))
    expect(await screen.findByText(/Couldn't save the project details/)).toBeInTheDocument()
    expect(box(/^Meter #/)).toHaveValue('M-1')
    await userEvent.click(button('Try Again'))
    expect(
      await screen.findByText('Project details saved.', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
  })

  it('opens from its old address, but not for a site the account does not have', async () => {
    const old = renderRoute(`/accounts/C1000130/details/edit?site=${siteNumber}`)
    expect(await screen.findByRole('form', { name: 'Project Details' })).toBeInTheDocument()
    old.unmount()
    // A site the account doesn't have shows its first one instead.
    renderRoute('/accounts/C1000130/details/edit?site=999')
    await screen.findByRole('form', { name: 'Project Details' })
    await waitFor(() => expect(box(/^Address/)).toHaveValue('3318 Cholla St'))
  })
})
