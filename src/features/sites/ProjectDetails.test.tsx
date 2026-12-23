import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ProjectDetails } from '../../api/types'
import { accountDetail } from '../../mocks/data/dealer'
import { server } from '../../mocks/node'
import { accountLink } from '../../test/accountMenu'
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
  it('opens from the account page with what is on file for the site', async () => {
    renderRoute(`/accounts/C1000130/details?site=${siteNumber}`)
    await userEvent.click(await screen.findByRole('link', { name: 'Edit details' }))
    expect(await screen.findByRole('form', { name: 'Project Details' })).toBeInTheDocument()
    // Still the account page, with the same cards.
    expect(screen.getByRole('heading', { level: 1, name: 'Marlow Finch' })).toBeInTheDocument()
    expect(accountLink('Details')).toHaveAttribute('aria-current', 'page')
    const cards = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(cards).toEqual([
      'Where it stands6042 Agave Trl',
      'Site address6042 Agave Trl',
      'Utility',
      'MSP + Install Type',
      'HOA Details',
      'Installation Agreement',
      'Utility Packet Agreement',
    ])
    expect(box(/^Site Name/)).toHaveFocus()
    expect(box(/^Address/)).toHaveValue('6042 Agave Trl')
    expect(box(/^City/)).toHaveValue('Mesa')
    expect(list(/^State/)).toHaveTextContent('Arizona')
    expect(box(/^Zip/)).toHaveValue('85205')
    expect(box(/^Usage/)).toHaveValue('11800')
    expect(list(/^Busbar Rating/)).toHaveTextContent('225 AMP')
    // Nothing to save yet.
    expect(button('Save changes')).toBeDisabled()
  })

  it('saves, then shows the changes in the same cards', async () => {
    const saved = watchSaves()
    const { router } = await open()
    await retype(/^Address/, '77 Copper Ridge Ave')
    await userEvent.click(screen.getByRole('radio', { name: 'Monthly' }))
    await retype(/^Usage/, '1,000')
    expect(box(/^Usage/)).toHaveAccessibleDescription('12,000 kWh a year')
    await pick(/^Service Rating/, '400 AMP')
    await pick(/^Install Type/, 'Flat Roof')
    await userEvent.click(screen.getByRole('radio', { name: 'Yes' }))
    await userEvent.type(await screen.findByRole('combobox', { name: /^Community Name/ }), 'juni')
    await userEvent.click(await screen.findByRole('option', { name: 'Juniper Flats (sample)' }))
    const agreement = within(screen.getByRole('region', { name: 'Installation Agreement' }))
    await userEvent.click(agreement.getByRole('combobox', { name: /^Authorized Signee/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Marlow Finch' }))
    expect(agreement.getByText('marlow.finch@example.com')).toBeInTheDocument()
    await userEvent.click(agreement.getByRole('checkbox', { name: 'Auto Send Document' }))
    await userEvent.click(button('Save changes'))

    expect(
      await screen.findByText('Project details saved.', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/accounts/C1000130/details')
    expect(router.state.location.search).toBe(`?site=${siteNumber}`)
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit details' })).toHaveFocus()
    expect(saved[0]).toMatchObject({
      address: '77 Copper Ridge Ave',
      usagePeriod: 'Monthly',
      usageKwh: 1000,
      mainService: { serviceRating: 400, mainBreaker: 400, busbarRating: 400 },
      installType: 'Flat Roof',
      hasHoa: true,
      hoaCommunity: 'Juniper Flats (sample)',
      installationAgreement: { signeeEmail: 'marlow.finch@example.com', autoSend: false },
      utilityPacket: { signeeEmail: '', autoSend: true },
    })
    // Every card on the account page has the new answers.
    const card = (name: string | RegExp) => screen.getByRole('region', { name })
    expect(card(/^Site/)).toHaveTextContent(/77 Copper Ridge Ave.*Mesa.*85205.*City of Mesa/)
    expect(card('Utility')).toHaveTextContent('1,000 kWh a month, 12,000 kWh a year')
    expect(card('MSP + Install Type')).toHaveTextContent(/400 AMP.*400 AMP.*400 AMP.*Flat Roof/)
    expect(card('HOA Details')).toHaveTextContent(/Yes.*Juniper Flats \(sample\)/)
    expect(card('Installation Agreement')).toHaveTextContent(/marlow\.finch@example\.com.*DocumentNo$/)
    expect(card('Utility Packet Agreement')).toHaveTextContent(/Not given.*DocumentYes$/)
    await userEvent.click(accountLink('Activity Log'))
    expect(screen.getByRole('table', { name: 'Activity Log' })).toHaveTextContent(
      `Project details updated for site ${siteNumber}`,
    )

    // Opening it again shows what was saved.
    await userEvent.click(accountLink('Details'))
    await userEvent.click(screen.getByRole('link', { name: 'Edit details' }))
    await screen.findByRole('form', { name: 'Project Details' })
    expect(box(/^Address/)).toHaveValue('77 Copper Ridge Ave')
    expect(list(/^Community Name/)).toHaveValue('Juniper Flats (sample)')
  })

  it('asks for the company on a commercial site only', async () => {
    const saved = watchSaves()
    const commercial = accountDetail('C1000101')!.sites.find((s) => s.type === 'Commercial')!
    const view = await open()
    expect(screen.queryByRole('textbox', { name: /^Site Company Name/ })).not.toBeInTheDocument()
    view.unmount()

    renderRoute(`/accounts/C1000101/details?site=${commercial.siteNumber}&edit=true`)
    expect(await screen.findByRole('textbox', { name: /^Site Company Name/ })).toHaveFocus()
    expect(box(/^Site Company Name/)).toBeRequired()
    expect(box(/^Site Company Name/)).toHaveValue(commercial.companyName)
    await waitFor(() => expect(list(/^Utility/)).toHaveTextContent(commercial.utility))
    if (!commercial.ratePlan) {
      await userEvent.click(list(/^Rate Plan/))
      await userEvent.click((await screen.findAllByRole('option'))[0])
    }
    await retype(/^Site Company Name/, '')
    await userEvent.click(button('Save changes'))
    expect(screen.getByText("Enter the site's company name")).toBeInTheDocument()
    expect(saved).toHaveLength(0)

    await retype(/^Site Company Name/, 'Sample Bakery LLC')
    await userEvent.click(button('Save changes'))
    expect(
      await screen.findByText('Project details saved.', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(saved[0].companyName).toBe('Sample Bakery LLC')
    expect(screen.getByRole('region', { name: /^Site address/ })).toHaveTextContent(
      'Site Company Name *Sample Bakery LLC',
    )
  })

  it('shows what to fix, and goes to the first field with a problem', async () => {
    const saved = watchSaves()
    await open()
    await retype(/^City/, '')
    await retype(/^Zip/, '852')
    await retype(/^Desired Offset/, 'lots')
    await userEvent.click(button('Save changes'))
    expect(screen.getByText('Enter the city')).toBeInTheDocument()
    expect(box(/^Zip/)).toHaveAccessibleDescription('Enter a 5-digit ZIP code')
    expect(box(/^Desired Offset/)).toHaveAccessibleDescription('Enter a number, like 100')
    await waitFor(() => expect(box(/^City/)).toHaveFocus())
    expect(saved).toHaveLength(0)
  })

  it('picks the permit office again when the city changes', async () => {
    await open()
    expect(list(/^AHJ/)).toHaveTextContent('City of Mesa')
    await retype(/^City/, 'Tempe')
    await waitFor(() => expect(list(/^AHJ/)).toHaveTextContent('City of Tempe'))
    await pick(/^AHJ/, 'Maricopa County')
    await retype(/^City/, 'Gilbert')
    await userEvent.click(list(/^AHJ/))
    expect(await screen.findByRole('option', { name: 'City of Gilbert' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Maricopa County' })).toHaveAttribute('aria-selected', 'true')
  })

  it('adds up a year of bills month by month', async () => {
    const saved = watchSaves()
    await open()
    await userEvent.click(screen.getByRole('radio', { name: 'Detail' }))
    const table = await screen.findByRole('table', { name: 'Monthly usage' })
    expect(screen.queryByRole('textbox', { name: /^Energy Bill/ })).not.toBeInTheDocument()
    await retype(/^January On Peak kWh/, '300')
    await retype(/^January Off Peak kWh/, '700')
    await retype(/^January Bill/, '130')
    await retype(/^February STD kWh/, 'x')
    await userEvent.click(button('Save changes'))
    expect(box(/^February STD kWh/)).toHaveAccessibleDescription(/Enter numbers only/)
    await waitFor(() => expect(box(/^February STD kWh/)).toHaveFocus())

    await retype(/^February STD kWh/, '1,000')
    await retype(/^February Bill/, '110')
    const total = within(table).getByRole('row', { name: /^Total/ })
    expect(total).toHaveTextContent('$240.00')
    expect(total).toHaveTextContent('2,000')
    expect(screen.getByText('$0.12')).toBeInTheDocument()
    await userEvent.click(button('Save changes'))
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
    expect(screen.getByRole('region', { name: 'Utility' })).toHaveTextContent(
      '2,000 kWh a year, given by month',
    )
  })

  it('asks before leaving with changes: keep editing, or discard', async () => {
    const { router } = await open()
    await retype(/^Meter #/, 'M-1')
    await userEvent.click(button('Cancel'))
    const question = await screen.findByRole('dialog', { name: 'Save your changes?' })
    await userEvent.click(within(question).getByRole('button', { name: 'Keep editing' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(box(/^Meter #/)).toHaveValue('M-1')

    await userEvent.click(screen.getByRole('link', { name: 'Proposals' }))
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
    await userEvent.click(button('Cancel'))
    await waitFor(() => expect(screen.queryByRole('form')).not.toBeInTheDocument())
    expect(router.state.location.search).toBe(`?site=${siteNumber}`)
    expect(screen.getByRole('link', { name: 'Edit details' })).toHaveFocus()
  })

  it('asks before another tab or site takes the edits away', async () => {
    const { router } = await open()
    await retype(/^Meter #/, 'M-1')
    await userEvent.click(accountLink('Notes'))
    await userEvent.click(await screen.findByRole('button', { name: 'Keep editing' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await userEvent.click(screen.getByRole('combobox', { name: /^Property address/ }))
    await userEvent.click(await screen.findByRole('option', { name: /3318 Cholla St/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(router.state.location.search).toBe('?site=130-0030-01'))
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })

  it('keeps the changes and offers to try again when saving fails', async () => {
    server.use(
      http.put('/api/accounts/:account/sites/:site/details', () => new HttpResponse(null, { status: 500 }), {
        once: true,
      }),
    )
    await open()
    await retype(/^Meter #/, 'M-1')
    await userEvent.click(button('Save changes'))
    expect(await screen.findByText(/Couldn't save the project details/)).toBeInTheDocument()
    expect(box(/^Meter #/)).toHaveValue('M-1')
    await userEvent.click(button('Try again'))
    expect(
      await screen.findByText('Project details saved.', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
  })

  it('opens from its old address, but not for a site the account does not have', async () => {
    const old = renderRoute(`/accounts/C1000130/details/edit?site=${siteNumber}`)
    expect(await screen.findByRole('form', { name: 'Project Details' })).toBeInTheDocument()
    old.unmount()
    renderRoute('/accounts/C1000130/details/edit?site=999')
    expect(await screen.findByRole('link', { name: 'Edit details' })).toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })
})
