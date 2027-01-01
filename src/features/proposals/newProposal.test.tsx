import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import type { NewProposal } from '../../api/types'
import { proposalCatalog as catalog } from '../../mocks/data/proposalCatalog'
import { systemChoices, systemSettings } from '../../mocks/data/settings'
import { downloadFile } from '../../lib/download'
import { server } from '../../mocks/node'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { startingForm, type ArrayRow } from './newProposal'
import { maxBackfeed, powerOutput } from './backfeed'
import { inverterFor, proposalTotals, recommendedPanels } from './proposalTotals'
import { changedLosses, standardLosses, totalLoss } from './systemLoss'

vi.mock('../../lib/download', () => ({ downloadFile: vi.fn() }))

/** Marlow Finch's third site, a new lead without proposals. */
const siteNumber = '130-0030-03'
const form = `/accounts/C1000130/proposals/new?site=${siteNumber}`

const box = (name: RegExp) => screen.getByRole('textbox', { name })
const list = (name: RegExp) => screen.getByRole('combobox', { name })
const button = (name: string) => screen.getByRole('button', { name })
const figure = (label: string) =>
  within(screen.getByLabelText('Proposal summary')).getByText(label).nextElementSibling
async function open() {
  const view = renderRoute(form)
  await screen.findByRole('heading', { level: 1, name: 'New Proposal' })
  // The tests' window is narrow, so the build panel starts folded.
  await userEvent.click(button('Expand Your Build'))
  return view
}
async function fill(field: HTMLElement, value: string) {
  await userEvent.clear(field)
  await userEvent.click(field)
  await userEvent.paste(value)
}
async function name(text: string) {
  await userEvent.click(button('Edit Proposal Name'))
  const window_ = within(await screen.findByRole('dialog', { name: 'Proposal Name' }))
  await fill(window_.getByRole('textbox', { name: /^Proposal Name/ }), text)
  await userEvent.click(window_.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
}
async function pick(field: RegExp, option: string) {
  await userEvent.click(list(field))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}
async function addArray(qty = '20') {
  await userEvent.click(button('Add Array'))
  await fill(box(/^Qty/), qty)
  await pick(/^Install Type/, 'Concrete Tile')
}
/** Keeps what the form saves, and lets it through to the fake API. */
function watchSaves() {
  const saved: NewProposal[] = []
  server.use(
    http.post('/api/accounts/:account/sites/:site/proposals', async ({ request }) => {
      saved.push((await request.clone().json()) as NewProposal)
    }),
  )
  return saved
}

describe('Add Proposal', () => {
  it('opens from the account page for the site on screen, with the dealer’s defaults', async () => {
    const { router } = renderRoute(`/accounts/C1000130/details?site=${siteNumber}`)
    // The account's card has one, and so do the site's Proposals.
    const [inCard, inProposals] = await screen.findAllByRole('button', { name: 'Add Proposal' })
    await userEvent.click(inProposals)
    const window_ = await screen.findByRole('dialog', { name: 'Add Proposal' })
    expect(window_).toHaveTextContent('You can change this until you generate plans.')
    expect(
      within(window_)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label') ?? b.textContent),
    ).toHaveLength(4)
    await userEvent.click(within(window_).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(window_).not.toBeInTheDocument())
    await userEvent.click(inCard)
    await userEvent.click(await screen.findByRole('button', { name: 'Solar' }))
    await screen.findByRole('heading', { level: 1, name: 'New Proposal' })
    expect(router.state.location.search).toBe(`?site=${siteNumber}&type=solar`)
    const defaults = systemSettings.own.residential
    expect(list(/^Panel Mfr\./)).toHaveTextContent(defaults.panelMaker)
    expect(list(/^Panel Model/)).toHaveTextContent(defaults.panelModel)
    expect(screen.getByRole('checkbox', { name: 'Payment' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Cash Flow' })).not.toBeChecked()
    expect(screen.getByText('Consumption monitor (sample)')).toBeInTheDocument()
    // And in the build beside the form.
    await userEvent.click(button('Expand Your Build'))
    expect(screen.getAllByText('Consumption monitor (sample)')).toHaveLength(2)
  })

  it('works out the totals as the form is filled in', async () => {
    await open()
    expect(
      screen.getByText(/^Add an array .* For 100% Offset Recm\. Panel Qty is 14 \[5\.74 kW\]$/),
    ).toBeInTheDocument()
    const summary = screen.getByLabelText('Proposal summary')
    expect(
      within(summary)
        .getAllByRole('term')
        .map((t) => t.textContent),
    ).toEqual(['Usage (kWh)', 'Production (kWh)', 'Offset (%)'])
    expect(figure('Offset (%)')).toHaveTextContent('--')
    expect(screen.queryByText('System Size')).not.toBeInTheDocument()
    await addArray('20')
    expect(screen.getByText('System Size').parentElement).toHaveTextContent('8.2 kW')
    await userEvent.click(button('Copy Array 1'))
    expect(screen.getByRole('group', { name: 'Array 2' })).toBeInTheDocument()
    expect(screen.getByText('System Size').parentElement).toHaveTextContent('16.4 kW')
    await userEvent.click(button('Remove Array 2'))
    expect(screen.getByText('System Size').parentElement).toHaveTextContent('8.2 kW')
  })

  it('says whose it is and for which site, with how to reach them', async () => {
    await open()
    const facts = screen.getByLabelText('Proposal facts')
    expect(
      within(facts)
        .getAllByRole('term')
        .map((t) => t.textContent),
    ).toEqual(['Type', 'Proposal Status', 'Customer', 'Rep', 'Utility', 'Last Modified'])
    const menu = within(screen.getByRole('navigation', { name: 'Proposal' }))
    expect(menu.getByRole('img', { name: new RegExp(`^Site: .*${siteNumber}`) })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^Customer: Marlow Finch/ }))
    const customer = within(await screen.findByRole('dialog', { name: 'Customer' }))
    expect(customer.getByRole('link', { name: 'marlow.finch@example.com' })).toBeInTheDocument()
    expect(customer.queryByText('Energy Consultant')).not.toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(await screen.findByRole('button', { name: /^Account Rep: / }))
    expect(await screen.findByRole('dialog', { name: 'Account Rep' })).toBeInTheDocument()
  })

  it('has the Save bar only while something is changed, and Cancel puts it back', async () => {
    await open()
    expect(screen.queryByRole('group', { name: 'Form actions' })).not.toBeInTheDocument()
    await userEvent.click(button('Add Down Payment'))
    // Straight on to its amount, and there's only one.
    expect(box(/^Amount of Down Payment/)).toHaveFocus()
    expect(button('Add Down Payment')).toBeDisabled()
    await fill(box(/^Amount of Down Payment/), '900')
    expect(button('Save Proposal')).toBeInTheDocument()
    await userEvent.click(button('Cancel'))
    expect(screen.queryByRole('table', { name: 'Adjustments' })).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Form actions' })).not.toBeInTheDocument()
  })

  it('sends a design request and shows the design large from the build panel', async () => {
    await open()
    await userEvent.click(button('Design Request'))
    const request = within(await screen.findByRole('dialog', { name: 'Design Request' }))
    await userEvent.click(request.getByRole('button', { name: 'Submit Request' }))
    expect(await screen.findByText(/^Design request sent for/)).toBeInTheDocument()
    // Nothing to see or download yet.
    for (const tool of ['Expand Design', 'Download Design']) expect(button(tool)).toBeDisabled()
    await addArray()
    await userEvent.click(button('Expand Design'))
    const large = within(await screen.findByRole('dialog', { name: 'Design' }))
    expect(large.getByRole('img', { name: 'Panel layout: array 1, 20 panels' })).toBeInTheDocument()
  })

  it('sets the location, and uploads, downloads and removes a picture of the design', async () => {
    const saved = watchSaves()
    await open()
    await userEvent.click(button('Set Location'))
    const window_ = within(await screen.findByRole('dialog', { name: 'Set Location' }))
    await fill(window_.getByRole('textbox', { name: /^Address/ }), '1509 Ironwood Pl')
    window_.getByRole('button', { name: /^Pin/ }).focus()
    await userEvent.keyboard('{ArrowRight}{ArrowUp}')
    await userEvent.click(window_.getByRole('button', { name: 'Set Location' }))
    expect(await screen.findByText('Location: 1509 Ironwood Pl')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Map: 1509 Ironwood Pl' })).toBeInTheDocument()

    const input = () => document.querySelector<HTMLInputElement>('input[type=file]')!
    await userEvent.upload(input(), new File(['x'], 'roof.pdf', { type: 'application/pdf' }), {
      applyAccept: false,
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('Pick a JPG or PNG picture')
    const upload = () => userEvent.upload(input(), new File(['x'], 'roof.jpg', { type: 'image/jpeg' }))
    await upload()
    expect(await screen.findByRole('img', { name: 'Uploaded design' })).toBeInTheDocument()
    await userEvent.click(button('Remove Picture'))
    expect(screen.queryByRole('img', { name: 'Uploaded design' })).not.toBeInTheDocument()
    await upload()
    await screen.findByRole('img', { name: 'Uploaded design' })
    await userEvent.click(button('Download Design'))
    await waitFor(() =>
      expect(downloadFile).toHaveBeenCalledWith(`${siteNumber}-design.jpg`, expect.any(Blob)),
    )

    await userEvent.click(button('Save Proposal'))
    await waitFor(() =>
      expect(saved[0]).toMatchObject({
        designImage: expect.stringMatching(/^data:image\/jpeg/),
        designLocation: { address: '1509 Ironwood Pl', x: 52, y: 48 },
      }),
    )
  })

  it('says what is missing and goes to the first problem', async () => {
    const saved = watchSaves()
    await open()
    await userEvent.click(button('Type: Solar. Change it'))
    await userEvent.click(await screen.findByRole('button', { name: 'Service' }))
    await screen.findByRole('radio', { name: /^Existing/ })
    await userEvent.click(button('Add Array'))
    await userEvent.click(button('Save Proposal'))
    expect(await screen.findByText('Pick one')).toBeInTheDocument()
    expect(screen.getByText('Enter how many panels')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('radio', { name: /^Existing/ })).toHaveFocus())
    expect(saved).toHaveLength(0)
  })

  it('keeps files with the site right away, and links them once it is saved', async () => {
    const saved = watchSaves()
    await open()
    const files = within(screen.getByRole('region', { name: 'Files' }))
    await userEvent.click(files.getByRole('button', { name: 'Add Files' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add Files' })
    await userEvent.upload(
      dialog.querySelector<HTMLInputElement>('input[type=file]')!,
      new File(['x'], 'panel-photo.pdf', { type: 'application/pdf' }),
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add File' }))
    expect(await files.findByRole('button', { name: 'panel-photo.pdf' })).toBeInTheDocument()
    // Adding a file doesn't send the proposal.
    expect(saved).toHaveLength(0)
    await userEvent.click(button('Add Down Payment'))
    await fill(box(/^Amount of Down Payment/), '900')
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(await screen.findByRole('button', { name: 'panel-photo.pdf' })).toBeInTheDocument()
    expect(saved[0]).toHaveProperty('fileIds', expect.arrayContaining([expect.any(String)]))
  }, 20_000)

  it('has no panels or inverter on an add-on, and keeps them for when the type goes back', async () => {
    const saved = watchSaves()
    await open()
    await addArray('20')
    const type = async (from: string, to: string) => {
      await userEvent.click(button(`Type: ${from}. Change it`))
      await userEvent.click(await screen.findByRole('button', { name: to }))
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    }
    const menu = within(screen.getByRole('navigation', { name: 'Proposal' }))
    const build = within(screen.getByRole('complementary', { name: 'Your Build' }))
    await type('Solar', 'Add-On')
    expect(screen.queryByRole('region', { name: 'Panels + Inverters' })).not.toBeInTheDocument()
    expect(menu.queryByRole('link', { name: /^Panels \+ Inverters/ })).not.toBeInTheDocument()
    expect(build.queryByRole('link', { name: 'Panels + Inverters' })).not.toBeInTheDocument()
    expect(figure('Production (kWh)')).toHaveTextContent('--')
    // So its commission is one amount, and its price has nothing per watt.
    await userEvent.click(button('Commission'))
    const dialog = within(await screen.findByRole('dialog', { name: 'Commission' }))
    expect(dialog.queryByText(/Per Watt|PPW/)).not.toBeInTheDocument()
    await fill(dialog.getByRole('textbox', { name: /^Lump Sum/ }), '600')
    expect(dialog.getByRole('row', { name: /^Total With Commission/ })).toHaveTextContent('$1,000.00')
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await type('Add-On', 'Solar')
    expect(box(/^Qty/)).toHaveValue('20')
    expect(menu.getByRole('link', { name: /^Panels \+ Inverters/ })).toBeInTheDocument()
    await type('Solar', 'Add-On')
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0]).toMatchObject({ kind: 'addOn', arrays: [] })
  })

  it('picks adders from the catalog', async () => {
    await open()
    await userEvent.click(button('Modify: Adders'))
    const catalogWindow = await screen.findByRole('dialog', { name: 'Adders' })
    const inWindow = within(catalogWindow)
    await userEvent.click(inWindow.getByRole('textbox', { name: 'Search Adders' }))
    await userEvent.paste('critter')
    expect(inWindow.getAllByRole('checkbox', { name: /\(sample\)/ })).toHaveLength(1)
    await userEvent.click(inWindow.getByRole('checkbox', { name: /Critter guard/ }))
    const quantity = inWindow.getByRole('textbox', { name: /^Quantity of Critter guard/ })
    await userEvent.clear(quantity)
    await userEvent.click(inWindow.getByRole('button', { name: 'Save' }))
    expect(inWindow.getByText('Enter how many')).toBeInTheDocument()
    await fill(quantity, '2')
    await userEvent.click(inWindow.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(catalogWindow).not.toBeInTheDocument())
    expect(button('Modify: Adders')).toHaveFocus()
    expect(box(/^Quantity of Critter guard/)).toHaveValue('2')
    await userEvent.click(button('Remove Critter guard (sample)'))
    expect(screen.queryByText('Critter guard (sample)')).not.toBeInTheDocument()
  })

  it('saves, then opens the proposal, and the account shows it with its note', async () => {
    const saved = watchSaves()
    const { router } = await open()
    await name(' Roof and garage ')
    expect(screen.getByRole('heading', { level: 1, name: 'Roof and garage' })).toBeInTheDocument()
    await addArray('20')
    await userEvent.click(button('Add Rebate'))
    await pick(/^Type of Rebate/, 'SAMPLE500')
    await userEvent.click(button('Add Down Payment'))
    await fill(box(/^Amount of Down Payment/), '1,500')
    // Notes are the account page's own: saved right away, on the site.
    await userEvent.click(button('Add Note'))
    const note = within(await screen.findByRole('dialog', { name: 'Add Note' }))
    await fill(note.getByRole('textbox', { name: /^Note/ }), 'Call before noon')
    await userEvent.click(note.getByRole('button', { name: 'Add Note' }))
    const notes = within(await screen.findByRole('region', { name: 'Internal Notes' }))
    expect(await notes.findByText('Call before noon')).toBeInTheDocument()
    expect(saved).toEqual([])
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await userEvent.click(button('Save Proposal'))

    expect(
      await screen.findByText(`Proposal ${siteNumber}-01 saved.`, undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/accounts/C1000130/proposals/${siteNumber}-01`)
    expect(await screen.findByRole('heading', { level: 1, name: 'Roof and garage' })).toBeInTheDocument()
    await act(() => router.navigate(`/accounts/C1000130/proposals?site=${siteNumber}`))
    expect(
      await within(await screen.findByRole('table', { name: 'Proposals' })).findByRole('link', {
        name: `${siteNumber}-01`,
      }),
    ).toBeInTheDocument()
    await userEvent.click(accountLink('Notes'))
    expect(screen.getByText('Call before noon')).toBeInTheDocument()
    expect(saved).toEqual([
      expect.objectContaining({
        proposalName: 'Roof and garage',
        kind: 'solar',
        existingCustomer: null,
        arrays: [expect.objectContaining({ installType: 'Concrete Tile', azimuth: 270, pitch: 20, qty: 20 })],
        adders: [{ id: 'a5', qty: 1 }],
        rebateCode: 'SAMPLE500',
        downPayment: 1500,
        dealerDiscount: null,
      }),
    ])
  })

  it('has the plans from the start, but no order parts, in one list without headings', async () => {
    await open()
    const menu = within(screen.getByRole('navigation', { name: 'Proposal' }))
    expect(menu.getByRole('link', { name: /^Plans/ })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Plans' })).toBeInTheDocument()
    for (const name of ['Order', 'Submit Order'])
      expect(menu.queryByRole('link', { name })).not.toBeInTheDocument()
    for (const name of ['Order', 'Submit Order'])
      expect(screen.queryByRole('region', { name })).not.toBeInTheDocument()
    for (const heading of ['Build', 'Price and Terms', 'Plans and Order'])
      expect(menu.queryByText(heading)).not.toBeInTheDocument()
  })

  it("saves an array's system loss with the proposal, not on its own", async () => {
    const saved = watchSaves()
    await open()
    await addArray('20')
    await userEvent.click(button('System Loss for Array 1'))
    const loss = within(await screen.findByRole('dialog', { name: 'Calculate System Loss' }))
    await fill(loss.getByRole('textbox', { name: /^Snow/ }), '10')
    await userEvent.click(loss.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    // Only the window was saved, not the form behind it.
    expect(saved).toHaveLength(0)
    await userEvent.click(button('System Loss for Array 1'))
    const again = within(await screen.findByRole('dialog', { name: 'Calculate System Loss' }))
    expect(again.getByText(/22\.67%/)).toBeInTheDocument()
    await userEvent.click(again.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0].arrays[0].losses).toMatchObject({ snow: 10 })
  })

  it('shows the arrays as cards or as a table, and keeps the choice', async () => {
    const { unmount } = await open()
    await addArray('20')
    const array = within(screen.getByRole('group', { name: 'Array 1' }))
    expect(screen.getByLabelText('Totals of Array 1')).toHaveTextContent('kW (DC)8.2kWh11,501Net Cost')
    // Now under the heading.
    expect(screen.getByText('For 100% Offset Recm. Panel Qty is 14 [5.74 kW]')).toBeInTheDocument()
    expect(array.queryByText(/%/)).not.toBeInTheDocument()
    await userEvent.click(
      within(screen.getByRole('group', { name: 'Show arrays as' })).getByRole('button', { name: 'Table' }),
    )
    const table = within(screen.getByRole('table', { name: 'Arrays' }))
    expect(table.getByRole('textbox', { name: 'Qty of Array 1' })).toHaveValue('20')
    await userEvent.click(table.getByRole('button', { name: 'Copy Array 1' }))
    expect(table.getByRole('row', { name: /^Subtotal/ })).toHaveTextContent('16.4')
    await userEvent.click(table.getByRole('button', { name: 'Remove Array 2' }))
    expect(screen.getByText('System Size').parentElement).toHaveTextContent('8.2 kW')
    unmount()
    await open()
    await userEvent.click(button('Add Array'))
    expect(screen.getByRole('table', { name: 'Arrays' })).toBeInTheDocument()
  })

  it("turns an array's panels, and explains the assembly", async () => {
    const saved = watchSaves()
    await open()
    await addArray('20')
    await userEvent.click(button('Orientation of Array 1: Portrait. Change to Landscape'))
    expect(
      screen.getByRole('img', { name: 'Panel layout: array 1, 20 panels, landscape' }),
    ).toBeInTheDocument()
    await userEvent.click(button('About the assembly'))
    expect(await screen.findByRole('tooltip', { name: /Max DC input/ })).toBeInTheDocument()
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0].arrays[0].orientation).toBe('Landscape')
  })

  it('hides every cost, on the page and in the build, from the window behind the dollar sign', async () => {
    await open()
    await addArray('20')
    const build = within(screen.getByRole('complementary', { name: 'Your Build' }))
    // Each part's cost, but no total: that depends on the plan.
    expect(build.getAllByText(/\$/).length).toBeGreaterThan(0)
    expect(build.queryByText('Base Cost')).not.toBeInTheDocument()
    expect(build.queryByText(/azimuth/)).not.toBeInTheDocument()
    const showCosts = async () => {
      await userEvent.click(build.getByRole('button', { name: 'Commission' }))
      const window_ = within(await screen.findByRole('dialog', { name: 'Commission' }))
      await userEvent.click(window_.getByRole('switch', { name: 'Hide Costs' }))
      // Only you can see this window, so its own figures stay.
      expect(window_.getByRole('row', { name: /^Base Cost/ })).toHaveTextContent('$12,900.00')
      await userEvent.click(window_.getByRole('button', { name: 'Cancel' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    }
    await showCosts()
    expect(build.queryByText(/\$/)).not.toBeInTheDocument()
    expect(screen.queryByText('Net Cost')).not.toBeInTheDocument()
    await showCosts()
    expect(screen.getAllByText('Net Cost')).not.toHaveLength(0)
  })

  it('takes the commission per watt or as a lump sum, in a window of its own', async () => {
    const saved = watchSaves()
    await open()
    const window_ = async () => {
      await userEvent.click(button('Commission'))
      return within(await screen.findByRole('dialog', { name: 'Commission' }))
    }
    const save = async (dialog: Awaited<ReturnType<typeof window_>>) => {
      await userEvent.click(dialog.getByRole('button', { name: 'Save' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    }
    let dialog = await window_()
    const perWatt = () => dialog.getByRole('textbox', { name: /^Per Watt/ })
    const lumpSum = () => dialog.getByRole('textbox', { name: /^Lump Sum/ })
    // Nothing to work it out over yet.
    expect(perWatt()).toBeDisabled()
    await fill(lumpSum(), 'lots')
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }))
    expect(dialog.getByText('Enter an amount, like 500')).toBeInTheDocument()
    await fill(lumpSum(), '820')
    await save(dialog)
    expect(screen.queryByText(/820/)).not.toBeInTheDocument()

    await addArray('20')
    dialog = await window_()
    // Typing either one works out the other.
    expect(perWatt()).toHaveValue('0.1')
    await fill(perWatt(), '0.5')
    expect(lumpSum()).toHaveValue('4100')
    // The costs make the base price, and the commission on top of it the system's.
    const line = (label: string) =>
      within(dialog.getByRole('row', { name: new RegExp(`^${label}`) }))
        .getAllByRole('cell')
        .map((c) => c.textContent)
    expect(line('Base Cost')).toEqual(['$12,900.00', '$1.57'])
    expect(line('Extra Cost')).toEqual(['$0.00', '$0.00'])
    expect(line('Base PPW')).toEqual(['$1.57'])
    expect(line('Commission')).toEqual(['$4,100.00', '$0.50'])
    expect(line('System PPW')).toEqual(['$2.07'])
    await userEvent.click(dialog.getByRole('button', { name: 'About Commission' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent(/depends on the plan type/)
    await userEvent.click(dialog.getByRole('button', { name: 'About Base PPW' }))
    expect(await screen.findByRole('tooltip', { name: /before commission/ })).toBeInTheDocument()
    await save(dialog)
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0]).toMatchObject({ commissionPerWatt: 0.5, commissionLumpSum: null })
  })

  it('lists what changes the price as a table or cards, and takes each off again', async () => {
    const saved = watchSaves()
    await open()
    await addArray('20')
    await userEvent.click(button('Add Discount'))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Dealer Discount' }))
    await waitFor(() => expect(box(/^Amount of Dealer Discount/)).toHaveFocus())
    await fill(box(/^Amount of Dealer Discount/), '820')
    const table = within(screen.getByRole('table', { name: 'Adjustments' }))
    expect(table.getByRole('row', { name: /^Discount Dealer/ })).toHaveTextContent('$0.10 per watt')
    await userEvent.click(button('Add Down Payment'))
    await userEvent.click(
      within(screen.getByRole('group', { name: 'Show Adjustments as' })).getByRole('button', {
        name: 'Cards',
      }),
    )
    const card = within(screen.getByRole('group', { name: 'Dealer Discount' }))
    expect(card.getByRole('textbox', { name: /^Amount/ })).toHaveValue('820')
    await userEvent.click(button('Remove Dealer Discount'))
    expect(screen.queryByRole('group', { name: 'Dealer Discount' })).not.toBeInTheDocument()
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(saved).toHaveLength(1))
    // Added, but left empty.
    expect(saved[0]).toMatchObject({ dealerDiscount: null, downPayment: null })
  })

  it('has the usual actions under More, with what needs a saved proposal switched off', async () => {
    await open()
    await userEvent.click(button('More actions'))
    const items = await screen.findAllByRole('menuitem')
    expect(screen.getByRole('menuitem', { name: 'Request Price Adjustment' })).toBeEnabled()
    const off = items.filter((i) => i.getAttribute('aria-disabled') === 'true')
    expect(off.map((i) => i.getAttribute('aria-label'))).toEqual([
      'Copy Proposal',
      'Cancel Proposal',
      'View History',
    ])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Request Site Survey' }))
    expect(await screen.findByRole('dialog', { name: /Survey/ })).toBeInTheDocument()
  })

  it('warns on the Power Output button when the main panel is too small, until a tap is added', async () => {
    await open()
    expect(button('Power Output 1A')).toBeInTheDocument()
    await addArray('40')
    const over = await screen.findByRole('button', { name: /^Power Output \d+A, over the limit$/ })
    await userEvent.click(over)
    const ratings = within(await screen.findByRole('dialog', { name: 'Power Output' }))
    expect(ratings.getByText('Max Backfeed')).toBeInTheDocument()
    expect(ratings.queryByText(/can take/)).not.toBeInTheDocument()
    expect(ratings.getByRole('combobox', { name: /^Busbar Rating/ })).toBeInTheDocument()
    await userEvent.click(ratings.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await userEvent.click(button('Add Main Service'))
    const work = within(await screen.findByRole('dialog', { name: 'Main Service' }))
    await userEvent.click(work.getByRole('checkbox', { name: /tap connection/ }))
    await userEvent.click(work.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('button', { name: /^Power Output \d+A$/ })).toBeInTheDocument()
  })

  const openAdders = async () => {
    await open()
    await userEvent.click(button('Modify: Adders'))
    return within(await screen.findByRole('dialog', { name: 'Adders' }))
  }
  const itemBoxes = (inside: ReturnType<typeof within>) =>
    inside.queryAllByRole('checkbox', { name: /\(sample\)/ })

  it('has a menu of the groups in the catalog, with info on each item', async () => {
    const adders = await openAdders()
    const groups = within(adders.getByRole('navigation', { name: 'Adders groups' }))
    expect(groups.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Favorites: 0 items, 0 selected',
      'Selected: 1 item, 1 selected',
      'Battery: 8 items, 0 selected',
      'Installation: 16 items, 0 selected',
      'Control: 8 items, 1 selected',
      'Fees: 9 items, 0 selected',
      'Exclusions: 9 items, 0 selected',
    ])
    await userEvent.click(adders.getByRole('button', { name: 'About Critter guard (sample)' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent(/keeps birds/)
    await userEvent.click(adders.getByRole('button', { name: 'Show Info' }))
    expect(adders.getByText(/keeps birds/)).toBeInTheDocument()
    await userEvent.click(adders.getByRole('checkbox', { name: /Critter guard/ }))
    await userEvent.click(adders.getByRole('button', { name: /^One more: Critter guard/ }))
    await userEvent.click(adders.getByRole('button', { name: 'Table' }))
    expect(adders.getByRole('row', { name: /Critter guard/ })).toHaveTextContent('$200.00')
    await userEvent.click(groups.getByRole('button', { name: /^Selected/ }))
    expect(itemBoxes(adders)).toHaveLength(2)
    expect(adders.getByRole('status')).toHaveTextContent(/^2 selected\s*\$600\.00$/)
    // A group brings everything back, and lights up.
    await userEvent.click(groups.getByRole('button', { name: /^Fees/ }))
    expect(itemBoxes(adders)).toHaveLength(50)
    expect(groups.getByRole('button', { name: /^Fees/ })).toHaveAttribute('aria-current', 'true')
  })

  it('keeps favorites, to see on their own', async () => {
    const adders = await openAdders()
    const favorites = adders.getByRole('button', { name: /^Favorites/ })
    await userEvent.click(favorites)
    expect(adders.getByText(/^No favorites yet/)).toBeInTheDocument()
    expect(favorites).toHaveAttribute('aria-pressed', 'true')
    // Clicked again, it's off, and everything is back.
    await userEvent.click(favorites)
    expect(favorites).toHaveAttribute('aria-pressed', 'false')
    expect(itemBoxes(adders)).toHaveLength(50)
    const star = adders.getByRole('button', { name: 'Favorite: Critter guard (sample)' })
    await userEvent.click(star)
    expect(star).toHaveAttribute('aria-pressed', 'true')
    // Starring one doesn't pick it.
    expect(adders.getByRole('checkbox', { name: /Critter guard/ })).not.toBeChecked()
    await userEvent.click(favorites)
    expect(itemBoxes(adders)).toHaveLength(1)
    expect(localStorage.getItem('ss360.favorites.adders')).toMatch(/^\["a\d+"\]$/)
  })

  it('picks an item with a click anywhere on its card or row, but not on what is in it', async () => {
    const adders = await openAdders()
    const box = () => adders.getByRole('checkbox', { name: /Critter guard/ })
    await userEvent.click(box().closest('li')!)
    expect(box()).toBeChecked()
    // Turned off at one, a click on it reaches what's around it.
    await userEvent.click(adders.getByRole('button', { name: /^One less: Critter/ }).parentElement!)
    expect(box()).toBeChecked()
    await userEvent.click(adders.getByRole('button', { name: 'Table' }))
    await userEvent.click(within(box().closest('tr')!).getByText('$100.00', { selector: 'td:nth-child(4)' }))
    expect(box()).not.toBeChecked()
  })

  it('shows the whole catalog as one table without its groups, sorted and filtered', async () => {
    const adders = await openAdders()
    await userEvent.click(adders.getByRole('switch', { name: 'By Group' }))
    await userEvent.click(adders.getByRole('button', { name: 'Table' }))
    expect(adders.queryByRole('navigation')).not.toBeInTheDocument()
    const table = within(adders.getByRole('table', { name: 'Adders' }))
    // The star comes first in a row, before its check box.
    expect(within(table.getAllByRole('row')[1]).getAllByRole('button')[0]).toHaveAccessibleName(/^Favorite: /)
    // A heading and all 50, by name, each saying its group.
    expect(table.getAllByRole('row')).toHaveLength(51)
    expect(table.getByRole('columnheader', { name: 'Description' })).toHaveAttribute('aria-sort', 'ascending')
    expect(table.getByRole('row', { name: /Consumption monitor/ })).toHaveTextContent('Control')
    await userEvent.click(table.getByRole('button', { name: 'Unit Cost' }))
    await userEvent.click(table.getByRole('button', { name: 'Unit Cost' }))
    expect(table.getAllByRole('row')[1]).toHaveTextContent('$7,500.00')

    await userEvent.click(adders.getByRole('button', { name: 'Filter' }))
    const filter = within(screen.getByRole('dialog', { name: 'Filter adders' }))
    await userEvent.click(filter.getByRole('button', { name: /^Control/ }))
    await userEvent.click(filter.getByRole('button', { name: 'Done' }))
    await waitFor(() => expect(table.getAllByRole('row')).toHaveLength(9))
    await userEvent.click(await adders.findByRole('button', { name: 'Clear Filters' }))

    await userEvent.click(adders.getByRole('button', { name: 'Selected (1)' }))
    expect(adders.getAllByRole('row')).toHaveLength(2)
    await userEvent.click(adders.getByRole('button', { name: /^All/ }))
    // Saving with a problem shows only what's picked, with the problem on it.
    await userEvent.clear(adders.getByRole('textbox', { name: /^Quantity of Consumption/ }))
    await userEvent.click(adders.getByRole('button', { name: 'Save' }))
    expect(adders.getAllByRole('row')).toHaveLength(2)
    expect(adders.getByText('Enter how many')).toBeInTheDocument()
    expect(localStorage.getItem('ss360.view.catalogGroups')).toBe('one list')
  })

  it('shows what was picked as cards or as a table', async () => {
    await open()
    const adders = within(screen.getByRole('region', { name: 'Adders' }))
    expect(adders.getByRole('list', { name: 'Adders' })).toHaveTextContent('Consumption monitor')
    await userEvent.click(adders.getByRole('button', { name: /^One more/ }))
    await userEvent.click(adders.getByRole('button', { name: 'Table' }))
    expect(adders.getByRole('row', { name: /^Total/ })).toHaveTextContent('$800.00')
  })

  it('saves the warranty picked for a battery', async () => {
    const saved = watchSaves()
    await open()
    await userEvent.click(button('Add Battery'))
    const batteries = within(await screen.findByRole('dialog', { name: 'Battery' }))
    await userEvent.click(batteries.getByRole('checkbox', { name: /10 kWh \(/ }))
    await userEvent.click(batteries.getByRole('checkbox', { name: /expansion/ }))
    await userEvent.click(batteries.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const warranty = within(screen.getByRole('region', { name: 'Warranty' }))
    const row = (name: RegExp) => warranty.getByRole('row', { name })
    expect(row(/^Battery: Home battery, 10 kWh \(/)).toHaveTextContent(/10 years\$0\.00$/)
    await pick(/^Type of Battery: Home battery, 10 kWh \(/, 'Extended Parts & Labor')
    expect(row(/^Battery: Home battery, 10 kWh \(/)).toHaveTextContent('$1,900.00')
    expect(warranty.getByText('Total Net Cost $1,900.00')).toBeInTheDocument()
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0].extendedWarranties).toEqual({ b3: 25 })
  })

  it('asks for how many years once a warranty is not standard, and prices it by the system', async () => {
    const saved = watchSaves()
    await open()
    await addArray('20')
    const warranty = within(screen.getByRole('region', { name: 'Warranty' }))
    // Only the standard one is offered for these, so there's nothing to pick.
    expect(warranty.getByRole('row', { name: /^Panel Manufacturer Warranty 25 years/ })).toBeInTheDocument()
    expect(warranty.queryByRole('combobox', { name: /^Years/ })).not.toBeInTheDocument()
    await pick(/^Type of Roof Penetration/, 'Extended')
    expect(list(/^Years of Roof Penetration/)).toHaveTextContent('10 years')
    await pick(/^Years of Roof Penetration/, '20 years')
    // $90 for each of the 8.2 kW.
    expect(warranty.getByRole('row', { name: /^Roof Penetration/ })).toHaveTextContent(/\$738\.00$/)
    const build = within(screen.getByRole('complementary', { name: 'Your Build' }))
    expect(build.getByRole('list', { name: 'Extended Warranty in this build' })).toHaveTextContent(
      'Roof Penetration20 years',
    )
    await userEvent.click(warranty.getByRole('button', { name: 'Cards' }))
    const cards = within(warranty.getByRole('list', { name: 'Installer Warranty' })).getAllByRole('listitem')
    expect(cards[0]).toHaveTextContent('Net Cost$738.00')
    // A standard one is free.
    expect(cards[1]).toHaveTextContent('Net Cost$0.00')
    expect(warranty.getByText('Total Net Cost $738.00')).toBeInTheDocument()
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0].extendedWarranties).toEqual({ roof: 20 })
  })

  it('keeps an allowance under its limit', async () => {
    const saved = watchSaves()
    await open()
    await userEvent.click(button('Add Allowance'))
    await pick(/^Type of Allowance 1/, 'Roofing')
    expect(screen.getByText('Up to $15,000.00')).toBeInTheDocument()
    await fill(box(/^Amount of Allowance 1/), '15,001')
    await userEvent.click(button('Save Proposal'))
    expect(await screen.findByText('The most is $15,000.00')).toBeInTheDocument()
    expect(saved).toHaveLength(0)
    await fill(box(/^Amount of Allowance 1/), '15,000')
    expect(screen.queryByText('The most is $15,000.00')).not.toBeInTheDocument()
  })

  it('starts with the type picked in the window', async () => {
    renderRoute(`${form}&type=service`)
    await screen.findByRole('heading', { level: 1, name: 'New Proposal' })
    expect(screen.getByRole('radio', { name: /^Existing/ })).toBeInTheDocument()
  })

  it('has its own menu, which goes back to the account', async () => {
    const { router } = await open()
    const menu = within(screen.getByRole('navigation', { name: 'Proposal' }))
    expect(menu.getByRole('link', { name: 'Adders (1)' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Account' })).not.toBeInTheDocument()
    await userEvent.click(menu.getByRole('link', { name: 'Back to Account' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/accounts/C1000130/proposals'))
  })

  it('has Generate Plans ready only once the build is', async () => {
    await open()
    // The adder every proposal starts with isn't enough for a solar one.
    expect(button('Generate Plans')).toBeDisabled()
    expect(screen.getByText('Add panels first.')).toBeInTheDocument()
    await userEvent.click(button('Add Array'))
    // A click shows what is missing.
    expect(screen.getByText('Fill in the required fields first.')).toBeInTheDocument()
    await userEvent.click(button('Generate Plans'))
    expect(await screen.findByText('Enter how many panels')).toBeInTheDocument()
    await fill(box(/^Qty/), '20')
    await pick(/^Install Type/, 'Concrete Tile')
    expect(button('Generate Plans')).toBeEnabled()
    expect(screen.getByText('Saves the proposal first.')).toBeInTheDocument()
  })

  it('saves and generates the plans in one go from the build panel', async () => {
    const saved = watchSaves()
    const { router } = await open()
    await addArray('20')
    await userEvent.click(button('Generate Plans'))
    expect(await screen.findByRole('table', { name: 'Plans' }, { timeout: 5000 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/accounts/C1000130/proposals/${siteNumber}-01`)
    expect(saved).toHaveLength(1)
  })

  it('keeps the saved proposal, and says so, when its plans fail', async () => {
    server.use(http.post('/api/proposals/:number/plans', () => new HttpResponse(null, { status: 500 })))
    const { router } = await open()
    await addArray('20')
    await userEvent.click(button('Generate Plans'))
    expect(
      await screen.findByText(/Proposal saved, but its plans couldn't be generated/, undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/accounts/C1000130/proposals/${siteNumber}-01`)
  })

  it('stays open when saving fails, and asks before leaving', async () => {
    server.use(
      http.post(
        '/api/accounts/:account/sites/:site/proposals',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    await open()
    await name('Garage')
    await userEvent.click(button('Save Proposal'))
    expect(await screen.findByText(/Couldn't save the proposal/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Back to Account' }))
    expect(await screen.findByRole('dialog', { name: 'Save your changes?' })).toBeInTheDocument()
  })

  it('needs a site', async () => {
    const { router } = renderRoute('/accounts/C1000130/proposals/new?site=nope')
    await waitFor(() => expect(router.state.location.pathname).toBe('/accounts/C1000130/proposals'))
  })
})

describe('proposal totals', () => {
  const start = startingForm(systemSettings.own.residential, catalog, [])
  const row: ArrayRow = {
    id: 1,
    assembly: systemChoices.assemblies[0].name,
    installType: 'Concrete Tile',
    azimuth: '180',
    pitch: '20',
    qty: '20',
    orientation: 'Portrait',
  }
  const base = { ...start, panelModel: 'Hyundai 410 W (sample)', adders: {}, arrays: [row] }
  const north = { ...base, arrays: [{ ...row, azimuth: '0' }] }

  it('adds up size, production and price', () => {
    const totals = proposalTotals(
      { ...base, batteries: { b1: '2' }, perWatt: '0.5', lumpSum: '100' },
      catalog,
    )
    expect(totals.kw).toBeCloseTo(8.2)
    expect(totals.kwh).toBe(13530)
    expect(totals.baseCost).toBe(20 * catalog.assemblyPrice[row.assembly] + 20000)
    expect(totals.commission).toBeCloseTo(4200)
    expect(proposalTotals(north, catalog).kwh).toBeLessThan(totals.kwh)
    expect(proposalTotals({ ...base, arrays: [] }, catalog).basePpw).toBeNull()
  })

  it('takes the system loss off the production', () => {
    expect(totalLoss()).toBeCloseTo(14.08, 2)
    const shaded = { ...row, losses: { ...standardLosses, shading: 51.5 } }
    expect(proposalTotals({ ...base, arrays: [shaded] }, catalog).kwh).toBe(6765)
    expect(changedLosses({ ...standardLosses })).toBeUndefined()
  })

  it('works out the breaker and what the main panel can take', () => {
    expect(powerOutput(11.5)).toBe(60)
    expect(powerOutput(null)).toBeNull()
    const panel = { serviceRating: 200, mainBreaker: 200, busbarRating: 200 }
    expect(maxBackfeed(panel, [])).toBe(40)
    expect(maxBackfeed(panel, [{}, { maxBackfeed: 200 }])).toBe(200)
  })

  it('suggests panels and an inverter', () => {
    expect(recommendedPanels(base, catalog, 13530, 100)).toBe(20)
    expect(recommendedPanels(base, catalog, 0, 100)).toBeNull()
    const [small, big] = systemChoices.inverters.Tesla
    expect(inverterFor(base, [small, big], catalog, 8.2)).toBe(small)
    expect(inverterFor(base, [small, big], catalog, 12)).toBe(big)
    expect(
      inverterFor({ ...base, autoInverter: false, inverterModel: small }, [small, big], catalog, 12),
    ).toBe(small)
  })
})
