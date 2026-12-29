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
import { inverterFor, proposalTotals, recommendedPanels } from './proposalTotals'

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
  await screen.findByRole('heading', { level: 1, name: 'Add Proposal' })
  return view
}
async function fill(field: HTMLElement, value: string) {
  await userEvent.clear(field)
  await userEvent.click(field)
  await userEvent.paste(value)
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
    const [inCard, inProposals] = await screen.findAllByRole('link', { name: 'Add Proposal' })
    expect(inProposals).toHaveAttribute('href', inCard.getAttribute('href'))
    await userEvent.click(inCard)
    await screen.findByRole('heading', { level: 1, name: 'Add Proposal' })
    expect(router.state.location.search).toBe(`?site=${siteNumber}`)
    const defaults = systemSettings.own.residential
    expect(list(/^Panel Manufacturer/)).toHaveTextContent(defaults.panelMaker)
    expect(list(/^Panel Model/)).toHaveTextContent(defaults.panelModel)
    expect(screen.getByRole('checkbox', { name: 'Payment' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Cash Flow' })).not.toBeChecked()
    expect(screen.getByText('Consumption monitor (sample)')).toBeInTheDocument()
  })

  it('works out the totals as the form is filled in', async () => {
    await open()
    expect(figure('Panels')).toHaveTextContent('0')
    await addArray('20')
    expect(figure('Panels')).toHaveTextContent('20')
    expect(figure('System size')).toHaveTextContent('8.2 kW')
    await userEvent.click(button('Copy Array 1'))
    expect(screen.getByRole('group', { name: 'Array 2' })).toBeInTheDocument()
    expect(figure('Panels')).toHaveTextContent('40')
    await userEvent.click(button('Remove Array 2'))
    expect(figure('Panels')).toHaveTextContent('20')
    await userEvent.click(button('Hide costs'))
    expect(screen.queryByText('Equipment cost')).not.toBeInTheDocument()
    expect(screen.queryByText(/Net cost/)).not.toBeInTheDocument()
  })

  it('says what is missing and goes to the first problem', async () => {
    const saved = watchSaves()
    await open()
    await userEvent.click(screen.getByRole('radio', { name: /^Service/ }))
    await userEvent.click(button('Add Array'))
    await userEvent.click(button('Show commission'))
    await fill(box(/^Commission Lump Sum/), 'lots')
    await userEvent.click(button('Hide commission'))
    await userEvent.click(button('Save proposal'))
    expect(await screen.findByText('Pick one')).toBeInTheDocument()
    expect(screen.getByText('Enter how many panels')).toBeInTheDocument()
    // The commission opens again, so its problem can be seen.
    expect(screen.getByText('Enter an amount, like 500')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('radio', { name: /^Existing/ })).toHaveFocus())
    expect(saved).toHaveLength(0)
  })

  it('picks adders from the catalog', async () => {
    await open()
    await userEvent.click(button('Add or change: Adders'))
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
    expect(button('Add or change: Adders')).toHaveFocus()
    expect(box(/^Quantity of Critter guard/)).toHaveValue('2')
    await userEvent.click(button('Remove Critter guard (sample)'))
    expect(screen.queryByText('Critter guard (sample)')).not.toBeInTheDocument()
  })

  it('saves, then opens the proposal, and the account shows it with its note', async () => {
    const saved = watchSaves()
    const { router } = await open()
    await fill(box(/^Proposal Name/), ' Roof and garage ')
    await addArray('20')
    await pick(/^Rebate/, 'SAMPLE500 ($500.00)')
    await fill(box(/^Down Payment/), '1,500')
    await fill(box(/^Internal Note/), 'Call before noon')
    await userEvent.click(button('Save proposal'))

    expect(
      await screen.findByText(`Proposal ${siteNumber}-01 saved.`, undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/accounts/C1000130/proposals/${siteNumber}-01`)
    expect(await screen.findByRole('heading', { level: 2, name: 'Roof and garage' })).toBeInTheDocument()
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

  it('stays open when saving fails, and asks before leaving', async () => {
    server.use(
      http.post(
        '/api/accounts/:account/sites/:site/proposals',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    await open()
    await fill(box(/^Proposal Name/), 'Garage')
    await userEvent.click(button('Save proposal'))
    expect(await screen.findByText(/Couldn't save the proposal/)).toBeInTheDocument()
    await userEvent.click(button('Cancel'))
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
