import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { NewProposal } from '../../api/types'
import { proposalCatalog as catalog } from '../../mocks/data/proposalCatalog'
import { systemChoices, systemSettings } from '../../mocks/data/settings'
import { server } from '../../mocks/node'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { startingForm, type ArrayRow } from './newProposal'
import { maxBackfeed, powerOutput } from './backfeed'
import { inverterFor, proposalTotals, recommendedPanels } from './proposalTotals'
import { changedLosses, standardLosses, totalLoss } from './systemLoss'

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
    expect(list(/^Panel Manufacturer/)).toHaveTextContent(defaults.panelMaker)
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
    const summary = screen.getByLabelText('Proposal summary')
    expect(
      within(summary)
        .getAllByRole('term')
        .map((t) => t.textContent),
    ).toEqual(['System size', 'Offset', 'Production', 'Usage'])
    expect(figure('System size')).toHaveTextContent('--')
    await addArray('20')
    expect(figure('System size')).toHaveTextContent('8.2 kW')
    await userEvent.click(button('Copy Array 1'))
    expect(screen.getByRole('group', { name: 'Array 2' })).toBeInTheDocument()
    expect(figure('System size')).toHaveTextContent('16.4 kW')
    await userEvent.click(button('Remove Array 2'))
    expect(figure('System size')).toHaveTextContent('8.2 kW')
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
    await fill(box(/^Internal Note/), 'Call before noon')
    expect(button('Save Proposal')).toBeInTheDocument()
    await userEvent.click(button('Cancel'))
    expect(box(/^Internal Note/)).toHaveValue('')
    expect(screen.queryByRole('group', { name: 'Form actions' })).not.toBeInTheDocument()
  })

  it('sends a design request and shows the design large from the build panel', async () => {
    await open()
    await userEvent.click(button('Design Request'))
    const request = within(await screen.findByRole('dialog', { name: 'Design Request' }))
    await userEvent.click(request.getByRole('button', { name: 'Submit Request' }))
    expect(await screen.findByText(/^Design request sent for/)).toBeInTheDocument()
    for (const tool of ['Set Location', 'Upload Design', 'Download Design'])
      expect(button(tool)).toBeInTheDocument()
    await userEvent.click(button('Expand Design'))
    expect(await screen.findByRole('dialog', { name: 'Design' })).toBeInTheDocument()
  })

  it('says what is missing and goes to the first problem', async () => {
    const saved = watchSaves()
    await open()
    await userEvent.click(button('Type: Solar. Change it'))
    await userEvent.click(await screen.findByRole('button', { name: 'Service' }))
    await screen.findByRole('radio', { name: /^Existing/ })
    await userEvent.click(button('Add Array'))
    await userEvent.click(button('Show Commission'))
    await fill(box(/^Commission Lump Sum/), 'lots')
    await userEvent.click(button('Hide Commission'))
    await userEvent.click(button('Save Proposal'))
    expect(await screen.findByText('Pick one')).toBeInTheDocument()
    expect(screen.getByText('Enter how many panels')).toBeInTheDocument()
    // The commission opens again, so its problem can be seen.
    expect(screen.getByText('Enter an amount, like 500')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('radio', { name: /^Existing/ })).toHaveFocus())
    expect(saved).toHaveLength(0)
  })

  it('picks adders from the catalog', async () => {
    await open()
    await userEvent.click(button('Add or Change: Adders'))
    const catalogWindow = await screen.findByRole('dialog', { name: 'Adders' })
    const inWindow = within(catalogWindow)
    await userEvent.click(inWindow.getByRole('textbox', { name: 'Search Adders' }))
    await userEvent.paste('critter')
    expect(inWindow.getAllByRole('checkbox')).toHaveLength(1)
    await userEvent.click(inWindow.getByRole('checkbox', { name: /Critter guard/ }))
    const quantity = inWindow.getByRole('textbox', { name: /^Quantity of Critter guard/ })
    await userEvent.clear(quantity)
    await userEvent.click(inWindow.getByRole('button', { name: 'Save' }))
    expect(inWindow.getByText('Enter how many')).toBeInTheDocument()
    await fill(quantity, '2')
    await userEvent.click(inWindow.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(catalogWindow).not.toBeInTheDocument())
    expect(button('Add or Change: Adders')).toHaveFocus()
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
    await pick(/^Rebate/, 'SAMPLE500 ($500.00)')
    await fill(box(/^Down Payment/), '1,500')
    await fill(box(/^Internal Note/), 'Call before noon')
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
        note: 'Call before noon',
      }),
    ])
  })

  it('shows every section from the start, also the ones that come later', async () => {
    await open()
    const menu = within(screen.getByRole('navigation', { name: 'Proposal' }))
    for (const name of [/^Plans/, 'Documents', 'Order Checklist'])
      expect(menu.getByRole('link', { name })).toBeInTheDocument()
    for (const name of ['Plans', 'Documents and order', 'Order Checklist'])
      expect(screen.getByRole('region', { name })).toBeInTheDocument()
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
    expect(screen.getByText('22.67%')).toBeInTheDocument()
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0].arrays[0].losses).toMatchObject({ snow: 10 })
  })

  it('warns when the main panel is too small, until a tap is added', async () => {
    await open()
    await addArray('40')
    expect(screen.getByText('Over the Limit')).toBeInTheDocument()
    await userEvent.click(button('Add or Change: Main Service'))
    const work = within(await screen.findByRole('dialog', { name: 'Main Service' }))
    await userEvent.click(work.getByRole('checkbox', { name: /tap connection/ }))
    await userEvent.click(work.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Fits')).toBeInTheDocument()
  })

  it('lists the catalog by group or from A to Z, with info on each item', async () => {
    await open()
    await userEvent.click(button('Add or Change: Adders'))
    const adders = within(await screen.findByRole('dialog', { name: 'Adders' }))
    expect(adders.getByRole('heading', { name: 'Roof' })).toBeInTheDocument()
    await userEvent.click(adders.getByRole('button', { name: 'About Critter guard (sample)' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent(/keeps birds/)
    await userEvent.click(adders.getByRole('button', { name: 'Show All Info' }))
    expect(adders.getByText(/keeps birds/)).toBeInTheDocument()
    await userEvent.click(adders.getByRole('button', { name: 'A to Z' }))
    expect(adders.queryByRole('heading', { name: 'Roof' })).not.toBeInTheDocument()
    expect(adders.getAllByRole('checkbox')[0]).toHaveAccessibleName('Battery shade (sample)')
    // What was picked stays picked.
    expect(adders.getByText('1 selected')).toBeInTheDocument()
  })

  it('saves the warranty picked for a battery', async () => {
    const saved = watchSaves()
    await open()
    await userEvent.click(button('Add or Change: Battery'))
    const batteries = within(await screen.findByRole('dialog', { name: 'Battery' }))
    await userEvent.click(batteries.getByRole('checkbox', { name: /10 kWh/ }))
    await userEvent.click(batteries.getByRole('checkbox', { name: /expansion/ }))
    await userEvent.click(batteries.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await pick(/^Battery: Home battery, 10 kWh/, 'Extended Parts & Labor')
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0].extendedBatteries).toEqual(['b3'])
  })

  it('keeps an allowance under its limit', async () => {
    const saved = watchSaves()
    await open()
    await userEvent.click(button('Add Allowance'))
    await pick(/^Allowance/, 'Roofing')
    expect(screen.getByText('Up to $15,000.00')).toBeInTheDocument()
    await fill(box(/^Amount/), '15,001')
    await userEvent.click(button('Save Proposal'))
    expect(await screen.findByText('The most is $15,000.00')).toBeInTheDocument()
    expect(saved).toHaveLength(0)
    await fill(box(/^Amount/), '15,000')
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
