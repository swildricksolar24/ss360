import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { FindUtilities } from '../../api/sites'
import { Providers } from '../../app/providers'
import { accounts, sites } from '../../mocks/data/dealer'
import { utilitiesFor } from '../../mocks/data/utilities'
import { accountLink, openSiteSwitch, siteSwitch } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { AddSiteDialog } from './AddSiteDialog'

const find: FindUtilities = async ({ state, zip }) => utilitiesFor(state, zip)

function open({ onSubmit = vi.fn(async () => {}), findUtilities = find } = {}) {
  const onClose = vi.fn()
  render(
    <Providers>
      <AddSiteDialog
        customer="Avery Quinn"
        accountNumber="C1000101"
        findUtilities={findUtilities}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    </Providers>,
  )
  return { onSubmit, onClose }
}

const box = (name: RegExp) => screen.getByRole('textbox', { name })
const list = (name: RegExp) => screen.getByRole('combobox', { name })
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Add Site' }))
async function fill(field: RegExp, value: string) {
  await userEvent.click(box(field))
  await userEvent.paste(value)
}
async function pick(field: RegExp, option: string) {
  await userEvent.click(list(field))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}
async function fillAddress(zip = '85282') {
  await fill(/^Address/, '410 Palo Verde Ln')
  await fill(/^City/, 'Tempe')
  await pick(/^State/, 'Arizona')
  await fill(/^Zip/, zip)
}

describe('Add New Site', () => {
  it('sends the site, with the utility picked from the address', async () => {
    const { onSubmit } = open()
    expect(screen.getByRole('dialog', { name: 'Add New Site' })).toHaveTextContent('Avery Quinn')
    await fillAddress()
    await waitFor(() => expect(list(/^Utility/)).toHaveTextContent('Salt River Project'))
    await pick(/^Rate Plan/, 'Basic (sample)')
    await submit()
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      type: 'Residential',
      siteName: '',
      companyName: '',
      address: '410 Palo Verde Ln',
      unit: '',
      city: 'Tempe',
      state: 'Arizona',
      zip: '85282',
      county: '',
      utility: 'Salt River Project',
      ratePlan: 'Basic (sample)',
      usagePeriod: 'Monthly',
      energyBill: null,
      usageKwh: null,
      autoSelectUtility: true,
      autoCalculate: true,
      desiredOffset: 100,
      demandKw: null,
    })
  })

  it('shows what to fix, and goes to the first field with a problem', async () => {
    const { onSubmit } = open()
    expect(list(/^Utility/)).toHaveAccessibleDescription('Enter the state and ZIP code first.')
    await submit()
    for (const message of ['Enter the street address', 'Enter the city', 'Pick a state'])
      expect(screen.getByText(message)).toBeInTheDocument()
    expect(box(/^Zip/)).toHaveAccessibleDescription('Enter a 5-digit ZIP code')
    await waitFor(() => expect(box(/^Address/)).toHaveFocus())
    await fillAddress()
    await submit()
    expect(await screen.findByText('Pick a rate plan')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('asks for the company name only for a commercial site', async () => {
    open()
    expect(screen.queryByRole('textbox', { name: /^Site Company Name/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Commercial' }))
    expect(box(/^Site Company Name/)).toBeRequired()
    await submit()
    expect(screen.getByText("Enter the site's company name")).toBeInTheDocument()
  })

  it('clears the rate plan when the utility changes', async () => {
    open()
    await fillAddress('85004')
    await waitFor(() => expect(list(/^Utility/)).toHaveTextContent('Arizona Public Service Co'))
    await pick(/^Rate Plan/, 'Fixed (R-1)')
    await pick(/^Utility/, 'Salt River Project')
    expect(list(/^Rate Plan/)).not.toHaveTextContent('Fixed (R-1)')
  })

  it('fills in the bill and the kWh from each other with Auto Calculate, as the Details cards do', async () => {
    open()
    await fillAddress()
    await waitFor(() => expect(list(/^Utility/)).toHaveTextContent('Salt River Project'))
    await fill(/^Energy Bill/, '130')
    expect(box(/^Usage/)).toHaveValue('1000')
    await userEvent.clear(box(/^Usage/))
    await fill(/^Usage/, '1,240')
    expect(box(/^Energy Bill/)).toHaveValue('161.20')
    // Off, each is typed on its own.
    await userEvent.click(screen.getByRole('checkbox', { name: 'Auto Calculate usage' }))
    await userEvent.clear(box(/^Energy Bill/))
    await fill(/^Energy Bill/, '90')
    expect(box(/^Usage/)).toHaveValue('1,240')
    // Auto Select is there too, and picking a utility turns it off.
    const auto = screen.getByRole('checkbox', { name: 'Auto Select Utility Company' })
    expect(auto).toBeChecked()
    await pick(/^Utility/, 'Arizona Public Service Co')
    expect(auto).not.toBeChecked()
    await userEvent.click(auto)
    expect(list(/^Utility/)).toHaveTextContent('Salt River Project')
  })

  it('says when utilities cannot be found, and looks again on submit', async () => {
    const findUtilities = vi.fn<FindUtilities>(() => Promise.reject(new Error('offline')))
    open({ findUtilities })
    await fillAddress()
    expect(await screen.findByText(/Couldn't find utilities/, {}, { timeout: 5000 })).toBeInTheDocument()
    findUtilities.mockImplementation(find)
    await submit()
    await waitFor(() => expect(list(/^Utility/)).toHaveTextContent('Salt River Project'))
  })

  it('asks before throwing away answers, and only then', async () => {
    const { onClose } = open()
    await fill(/^City/, 'Mesa')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).not.toHaveBeenCalled()
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
  })

  it('adds the site to the account and opens it', async () => {
    const account = accounts.find((a) => a.siteCount === 1 && a.status === 'Active')!
    const first = sites.find((s) => s.accountNumber === account.accountNumber)!
    const added = first.siteNumber.replace(/-01$/, '-02')
    const { router } = renderRoute(`/accounts/${account.accountNumber}/details`)
    await userEvent.click(await screen.findByRole('button', { name: 'Add Site' }))
    await fillAddress()
    await fill(/^Unit/, '4')
    await waitFor(() => expect(list(/^Utility/)).toHaveTextContent('Salt River Project'))
    await pick(/^Rate Plan/, 'Basic (sample)')
    await fill(/^Usage/, '1000')
    await submit()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(router.state.location.search).toBe(`?site=${added}`)
    expect(screen.getByText('410 Palo Verde Ln Unit 4 added.')).toBeInTheDocument()
    await waitFor(() => expect(siteSwitch()).toHaveAccessibleName(/410 Palo Verde Ln/))
    // Both sites, See All Sites, Add Site and Delete Site.
    expect(await openSiteSwitch()).toHaveLength(5)
    await userEvent.keyboard('{Escape}')
    expect(siteSwitch()).toHaveAccessibleName(new RegExp(added))
    const card = within(await screen.findByRole('region', { name: 'Address' }))
    await waitFor(() =>
      expect(card.getByRole('textbox', { name: /^Address/ })).toHaveValue('410 Palo Verde Ln'),
    )
    expect(card.getByRole('textbox', { name: /^Unit #/ })).toHaveValue('4')
    expect(card.getByRole('textbox', { name: /^City/ })).toHaveValue('Tempe')
    expect(card.getByRole('textbox', { name: /^Zip/ })).toHaveValue('85282')
    await userEvent.click(accountLink('Activity Log'))
    expect(screen.getByRole('table', { name: 'Activity Log' })).toHaveTextContent(`Site ${added} added`)
  })
})
