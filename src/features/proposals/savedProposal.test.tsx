import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { NewProposal, Order, Proposal, SavedProposal } from '../../api/types'
import { proposals } from '../../mocks/data/dealer'
import { proposalCatalog as catalog } from '../../mocks/data/proposalCatalog'
import { findProposal, keepProposal, makePlans } from '../../mocks/data/proposalStore'
import { systemSettings } from '../../mocks/data/settings'
import { server } from '../../mocks/node'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { savedSample } from '../../test/savedSample'
import { acknowledgementGroups } from './acknowledgements'
import { formFromProposal, proposalFromForm, startingForm } from './newProposal'
import { proposalStep } from './savedProposal'

const sample = (test: (p: Proposal) => boolean) => proposals.find(test)!
const created = sample((p) => p.status === 'Created' && p.type === 'Solar')
const accepted = sample((p) => p.proposalNumber === '130-0030-02-01')
const canceled = sample((p) => p.status === 'Canceled')
const submitted = sample((p) => p.orderStatus === 'Under Review')
const flagged = sample((p) => p.orderStatus === 'Attention Required')

const pageOf = (p: Proposal) => `/accounts/${p.accountNumber}/proposals/${p.proposalNumber}`
async function open(p: Proposal) {
  const view = renderRoute(pageOf(p))
  await screen.findByRole('heading', { level: 1, name: p.proposalName })
  return view
}
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const card = (name: string) => within(screen.getByRole('region', { name }))
/** The tests' window is narrow, so the build panel starts folded. */
const openBuild = () => userEvent.click(button('Expand Your Build'))
const build = () => within(screen.getByRole('complementary', { name: 'Your Build' }))
async function generatePlans() {
  await openBuild()
  await userEvent.click(build().getByRole('button', { name: 'Generate Plans' }))
}
/** The buttons in the top card. */
const footer = () => within(screen.getByRole('group', { name: 'Proposal actions' }))
const get = async <T,>(path: string) =>
  (await (await fetch(new URL(path, window.location.origin))).json()) as T
const savedNow = (p: Proposal) => get<SavedProposal>(`/api/proposals/${p.proposalNumber}`)
async function choose(menu: string, item: string) {
  await userEvent.click(button(menu))
  await userEvent.click(await screen.findByRole('menuitem', { name: item }))
}
const layoutItem = async () => {
  await userEvent.click(button('Your profile'))
  return screen.findByRole('menuitemcheckbox', { name: 'New Layout' })
}
/** From the Account drop-down. */
async function switchLayout() {
  await userEvent.click(await layoutItem())
  await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
}
async function confirm(title: string, label: string) {
  const dialog = await screen.findByRole('dialog', { name: title })
  await userEvent.click(within(dialog).getByRole('button', { name: label }))
  await waitFor(() => expect(dialog).not.toBeInTheDocument())
}
const steps = () => card('Submit Order')
const submitOrder = () => confirm('Order Approval Acknowledgement', 'Acknowledge and Submit')
async function addFile(dialogName: string, name: string) {
  const dialog = await screen.findByRole('dialog', { name: dialogName })
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add File' }))
  expect(within(dialog).getByText('Choose at least one file')).toBeInTheDocument()
  await userEvent.upload(
    dialog.querySelector<HTMLInputElement>('input[type=file]')!,
    new File(['x'], name, { type: 'application/pdf' }),
  )
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add File' }))
  await waitFor(() => expect(dialog).not.toBeInTheDocument())
}
const fileNames = async (p: Proposal) => (await savedNow(p)).files.map((f) => f.name)

describe('Saved proposal', () => {
  it('opens from the Proposals list, with a menu of its own that goes back to the account', async () => {
    const { router } = renderRoute('/proposals')
    await userEvent.type(await screen.findByRole('searchbox'), created.proposalNumber)
    await userEvent.click(screen.getByRole('link', { name: created.proposalNumber }))
    await screen.findByRole('heading', { level: 1, name: created.proposalName })
    expect(router.state.location.pathname).toBe(pageOf(created))
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      created.proposalName,
    ])
    expect(screen.queryByRole('navigation', { name: 'Account' })).not.toBeInTheDocument()
    const menu = within(screen.getByRole('navigation', { name: 'Proposal' }))
    expect(menu.getByRole('link', { name: 'Plans (4)' })).toHaveAttribute('href', '#proposal-plans')
    // Whose it is, now that the account's card isn't there.
    expect(screen.getByRole('main')).toHaveTextContent(created.name)
    await userEvent.click(menu.getByRole('link', { name: 'Back to Account' }))
    expect(await screen.findByRole('table', { name: 'Proposals' })).toBeInTheDocument()
  })

  it('has no panels or inverter on an add-on', async () => {
    // One to change, and one to read.
    for (const status of ['Created', 'Accepted']) {
      const { unmount } = await open(sample((p) => p.status === status && p.type === 'Add On'))
      expect(screen.getByRole('region', { name: 'Battery' })).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: 'Panels + Inverters' })).not.toBeInTheDocument()
      const menu = within(screen.getByRole('navigation', { name: 'Proposal' }))
      expect(menu.queryByRole('link', { name: /^Panels \+ Inverters/ })).not.toBeInTheDocument()
      await switchLayout()
      if (status === 'Created') {
        const tiles = await screen.findByRole('list', { name: 'Proposal parts' })
        expect(tiles).not.toHaveTextContent('Panels + Inverters')
        expect(screen.getByRole('region', { name: 'System summary' })).not.toHaveTextContent('Inverters')
      }
      unmount()
      localStorage.clear()
    }
  })

  it('compares the plans, with commission hidden until asked for', async () => {
    await open(created)
    const table = screen.getByRole('table', { name: 'Plans' })
    expect(within(table).getAllByRole('columnheader')).toHaveLength(4)
    const commission = within(table).getByRole('row', { name: /^Commission/ })
    expect(commission).toHaveTextContent('*****')
    await userEvent.click(card('Plans').getAllByRole('button', { name: 'Show Commission' })[0])
    expect(commission).toHaveTextContent('$1,500.00')
    // Plan D is bought outright.
    expect(within(table).getByRole('row', { name: /^Amount Financed/ })).toHaveTextContent(/--$/)
  })

  it("has the live portal's cards, in its order", async () => {
    const names = () =>
      within(screen.getByRole('main'))
        .getAllByRole('region')
        .map((r) => r.getAttribute('aria-label') ?? within(r).getAllByRole('heading')[0].textContent)
    const cards = [
      'Panels + Inverters',
      'Battery',
      'Adders',
      'Main Service',
      'Warranty',
      'Adjustments',
      'Proposal Information',
      'Internal Notes',
      'Files',
    ]
    const { unmount } = await open(created)
    expect(names()).toEqual([...cards, 'Plans'])
    expect(screen.queryByRole('link', { name: 'Submit Order' })).not.toBeInTheDocument()
    unmount()
    await open(accepted)
    expect(names()).toEqual([...cards, 'Accepted Plan', 'Submit Order'])
    expect(
      steps()
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['Send Documents', 'Attach Files', 'Add a Note', 'Review and Submit'])
  })

  it('has the Power Output button, with what it goes by only to read', async () => {
    await open(accepted)
    expect(card('Main Service').queryByText(/Fits|can take/)).not.toBeInTheDocument()
    await userEvent.click(card('Main Service').getByRole('button', { name: /^Power Output \d+A/ }))
    const ratings = within(await screen.findByRole('dialog', { name: 'Power Output' }))
    expect(ratings.getByText('Busbar Rating')).toBeInTheDocument()
    expect(ratings.getByText('Max Backfeed')).toBeInTheDocument()
    expect(ratings.queryByRole('combobox')).not.toBeInTheDocument()
    await userEvent.click(ratings.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('adds up what the system costs', async () => {
    await open(accepted)
    const { breakdown, productionKwh } = await savedNow(accepted)
    expect(breakdown.arrays.reduce((sum, a) => sum + a.qty, 0)).toBe(accepted.panelQty)
    expect(breakdown.arrays.reduce((sum, a) => sum + a.kw, 0)).toBeCloseTo(accepted.kwDc!)
    expect(breakdown.arrays.reduce((sum, a) => sum + a.kwh, 0)).toBe(productionKwh)
    expect(card('Adders').getByText('Total $500.00')).toBeInTheDocument()
  })

  it('lists the entire build beside the page, with or without costs, and folds away', async () => {
    await open(accepted)
    const { equipment } = await savedNow(accepted)
    await openBuild()
    for (const { name } of equipment) expect(build().getByText(name)).toBeInTheDocument()
    expect(build().getAllByText(/\$/).length).toBeGreaterThan(0)
    expect(build().queryByText('Base Cost')).not.toBeInTheDocument()
    // Its commission is only to read now.
    await userEvent.click(build().getByRole('button', { name: 'Commission' }))
    const commission = within(await screen.findByRole('dialog', { name: 'Commission' }))
    expect(commission.queryByRole('textbox')).not.toBeInTheDocument()
    expect(commission.getByText('Base Cost')).toBeInTheDocument()
    const hide = commission.getByRole('switch', { name: 'Hide Costs' })
    expect(hide).not.toBeChecked()
    await userEvent.click(hide)
    expect(hide).toBeChecked()
    expect(commission.getByText('Base Cost')).toBeInTheDocument()
    expect(commission.getByRole('row', { name: /^Commission/ })).toHaveTextContent('$1,500.00')
    await userEvent.click(commission.getByRole('button', { name: 'Done' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(build().queryByText(/\$/)).not.toBeInTheDocument()
    expect(build().getByRole('link', { name: /Design Studio/ })).toHaveAttribute('target', '_blank')
    // Its plans are settled.
    expect(build().queryByRole('button', { name: 'Generate Plans' })).not.toBeInTheDocument()
    await userEvent.click(build().getByRole('button', { name: 'Minimize Your Build' }))
    expect(build().queryByText(equipment[0].name)).not.toBeInTheDocument()
    await userEvent.click(build().getByRole('button', { name: 'Expand Your Build' }))
    expect(build().getByText(equipment[0].name)).toBeInTheDocument()
  })

  it('has nothing to generate until a price changes, then asks before replacing the plans', async () => {
    await open(created)
    // The tests' window is narrow, so it starts folded.
    await userEvent.click(build().getByRole('button', { name: 'Expand Your Build' }))
    const generate = () => build().getByRole('button', { name: 'Generate Plans' })
    expect(generate()).toBeDisabled()
    expect(build().getByText('Plans are up to date.')).toBeInTheDocument()
    const qty = screen.getByRole('textbox', { name: /^Qty/ })
    await userEvent.clear(qty)
    await userEvent.type(qty, '30')
    expect(build().getByText('Updates the current plans.')).toBeInTheDocument()
    await userEvent.click(generate())
    expect(await screen.findByRole('dialog', { name: 'Generate the plans again?' })).toBeInTheDocument()
  })

  it('shows an accepted one in the same format as an open one, to read', async () => {
    const parts = () =>
      [
        'Panels + Inverters',
        'Battery',
        'Adders',
        'Main Service',
        'Warranty',
        'Adjustments',
        'Proposal Information',
      ].map((name) => card(name).getAllByRole('heading')[0].textContent)
    const headings = () =>
      card('Panels + Inverters')
        .getAllByRole('heading')
        .map((h) => h.textContent)
    const first = await open(created)
    const before = { parts: parts(), headings: headings() }
    first.unmount()

    await open(accepted)
    expect({ parts: parts(), headings: headings() }).toEqual(before)
    for (const name of ['Panels + Inverters', 'Adders', 'Main Service', 'Warranty'])
      expect(card(name).getByRole('button', { name: 'Table' })).toBeInTheDocument()
    // Nothing to fill in.
    for (const name of before.parts)
      for (const role of ['textbox', 'combobox', 'checkbox', 'tab'])
        expect(card(name!).queryByRole(role)).not.toBeInTheDocument()

    expect(card('Panels + Inverters').getByRole('group', { name: 'Array 1' })).toHaveTextContent('Portrait')
    await userEvent.click(card('Panels + Inverters').getByRole('button', { name: 'Table' }))
    expect(card('Panels + Inverters').getByRole('table', { name: 'Arrays' })).toHaveTextContent('Subtotal')
    expect(card('Adjustments').getByText('No adjustments.')).toBeInTheDocument()
    expect(card('Adjustments').getByText(/Permit Fees/)).toBeInTheDocument()
    expect(card('Proposal Information').getByRole('list')).toHaveTextContent('Proposal Name: shown')
    expect(card('Warranty').getByRole('row', { name: /^Panel/ })).toHaveTextContent('25 years')
    expect(card('Warranty').getByRole('row', { name: /^Racking/ })).toBeInTheDocument()
  })

  it('lists what changed the price of an accepted one', async () => {
    const record = findProposal(accepted.proposalNumber)!
    keepProposal({
      ...record,
      content: {
        ...record.content,
        allowances: [{ type: 'Roof Repair', amount: 500 }],
        downPayment: 1000,
        dealerDiscount: 250,
      },
    })
    await open(accepted)
    const row = (name: RegExp) => card('Adjustments').getByRole('row', { name })
    expect(row(/^Allowance Roof Repair/)).toHaveTextContent('$500.00')
    expect(row(/^Down Payment/)).toHaveTextContent('$1,000.00')
    expect(row(/^Discount Dealer/)).toHaveTextContent('$250.00')
    await userEvent.click(card('Adjustments').getByRole('button', { name: 'Cards' }))
    expect(card('Adjustments').getByRole('group', { name: 'Allowance: Roof Repair' })).toHaveTextContent(
      '$500.00',
    )
  })

  it('shares a plan by email and text, then accepts it, which starts the order', async () => {
    await open(created)
    await choose('Actions for Plan A', 'Preview / Share / Print Proposal')
    const preview = within(await screen.findByRole('dialog', { name: 'Plan A Proposal' }))
    const paper = await preview.findByRole('article', { name: `Proposal for ${created.name}` })
    expect(paper).not.toHaveTextContent(/commission/i)
    // The same system as on the page.
    const { content } = await savedNow(created)
    expect(paper).toHaveTextContent(content.panelModel)
    await userEvent.click(preview.getByRole('button', { name: 'Share' }))
    await confirm('Share Plan A', 'Send Email and Text')
    expect(await screen.findByText('Plan A shared by email and text.')).toBeInTheDocument()
    await userEvent.click(preview.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await within(screen.getByRole('table', { name: 'Plans' })).findByText('Sent')).toBeInTheDocument()

    await choose('Actions for Plan B', 'Accept Proposal')
    const other = (await savedNow(created)).acceptedForSite
    expect(other).toHaveLength(1)
    const accept = await screen.findByRole('dialog', { name: 'Accept Plan B?' })
    expect(within(accept).getByRole('link', { name: other[0] })).toBeInTheDocument()
    // The site has one accepted already, so this one takes its place.
    await confirm('Accept Plan B?', 'Cancel Other and Accept')
    expect(await screen.findByRole('heading', { name: 'Accepted Plan' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()

    // The commission is always there now, and the other plans can be looked back at.
    expect(screen.queryByRole('button', { name: /^(Show|Hide) Commission$/ })).not.toBeInTheDocument()
    expect(card('Accepted Plan').getByText('Commission').closest('li')).toHaveTextContent('$1,500.00')
    await userEvent.click(button('Show All Plans'))
    const table = within(screen.getByRole('table', { name: 'Plans' }))
    expect(table.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      expect.stringMatching(/Plan A.*Not Accepted$/),
      expect.stringMatching(/Plan B.*Accepted$/),
      expect.stringMatching(/Plan C.*Not Accepted$/),
      expect.stringMatching(/Plan D.*Not Accepted$/),
    ])
    expect(table.getByRole('row', { name: /^Commission/ })).toHaveTextContent('$1,500.00')
    expect(screen.queryByRole('button', { name: 'Actions for Plan A' })).not.toBeInTheDocument()
    await userEvent.click(button('View Plan C'))
    expect(await screen.findByRole('dialog', { name: 'Plan C Proposal' })).toBeInTheDocument()
    await userEvent.click(button('Close'))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await userEvent.click(button('Show Accepted Plan'))
    expect(screen.getByRole('heading', { name: 'Accepted Plan' })).toBeInTheDocument()

    const saved = await savedNow(created)
    expect(saved.plans.map((p) => p.letter)).toEqual(['B'])
    expect(saved.otherPlans.map((p) => p.letter)).toEqual(['A', 'C', 'D'])
    expect((await get<SavedProposal>(`/api/proposals/${other[0]}`)).proposal.status).toBe('Canceled')
    const orders = await get<Order[]>('/api/orders')
    expect(orders).toContainEqual(
      expect.objectContaining({
        proposalNumber: created.proposalNumber,
        orderStatus: 'Pending Submission',
        submittedOn: null,
      }),
    )
  })

  it('goes from accepted to a submitted order', async () => {
    const { router } = await open(accepted)
    const submit = build().getByRole('button', { name: 'Submit Order' })
    expect(steps().queryByTitle('Done')).not.toBeInTheDocument()

    for (const name of ['Installation Agreement', 'Utility Packet']) {
      await userEvent.click(button(`Share ${name}`))
      const paper = within(await screen.findByRole('dialog', { name }))
      await userEvent.click(await paper.findByRole('button', { name: 'Send for Signature' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    }
    expect(screen.getAllByText('Out for Signature')).toHaveLength(2)
    expect(await steps().findByTitle('Done')).toBeInTheDocument()

    // Typed, but not saved: it goes with the order all the same.
    await userEvent.type(screen.getByRole('textbox', { name: 'Order Note' }), 'Call before noon')

    await userEvent.click(submit)
    const asked = await screen.findByRole('dialog', { name: 'Order Approval Acknowledgement' })
    expect(asked).toHaveTextContent("You can submit now. If we need anything else, we'll let you know.")
    expect(asked).toHaveTextContent('a copy of the deed is needed')
    expect(within(asked).queryByRole('checkbox')).not.toBeInTheDocument()
    await submitOrder()
    // With the office now, so it can only be read.
    const read = await screen.findByRole('region', { name: 'Order' })
    expect(within(read).getByText(/^Acknowledged by/)).toBeInTheDocument()
    expect(within(read).queryByRole('button', { name: 'Submit Order' })).not.toBeInTheDocument()
    expect((await savedNow(accepted)).orderNotes.map((n) => n.note)).toEqual(['Call before noon'])

    // The account shows the same.
    await act(() => router.navigate('/accounts/C1000130/details?site=130-0030-02'))
    await screen.findByRole('heading', { level: 1 })
    await userEvent.click(accountLink('Activity Log'))
    expect(screen.getByText('Proposal 130-0030-02-01 order submitted')).toBeInTheDocument()
  }, 20_000)

  it('can be submitted with nothing sent, signed or on file', async () => {
    await open(accepted)
    expect((await savedNow(accepted)).acknowledgement).toBeNull()
    await userEvent.click(steps().getByRole('button', { name: 'Submit Order' }))
    await submitOrder()
    const { proposal, acknowledgement } = await savedNow(accepted)
    expect(acknowledgement?.by).toBeTruthy()
    expect(proposal).toMatchObject({ agreement: 'Not Sent', orderStatus: 'Pending Review' })
  })

  it('saves the order note like any other change, and asks before leaving without it', async () => {
    const { router } = await open(accepted)
    const note = screen.getByRole('textbox', { name: 'Order Note' })
    const noBar = () =>
      waitFor(() => expect(screen.queryByRole('group', { name: 'Form actions' })).not.toBeInTheDocument())
    await userEvent.type(note, 'Gate code is on file')
    await userEvent.click(button('Save Changes'))
    await noBar()
    expect(note).toHaveValue('Gate code is on file')
    expect((await savedNow(accepted)).orderNotes.map((n) => n.note)).toEqual(['Gate code is on file'])
    // Cancel puts back what was saved, and an empty box takes the note off.
    await userEvent.type(note, '. Or not')
    await userEvent.click(within(screen.getByRole('group', { name: 'Form actions' })).getByText('Cancel'))
    await noBar()
    expect(note).toHaveValue('Gate code is on file')
    await userEvent.clear(note)
    await userEvent.click(button('Save Changes'))
    await noBar()
    expect((await savedNow(accepted)).orderNotes).toEqual([])

    await userEvent.type(note, 'One more')
    await userEvent.click(screen.getByRole('link', { name: 'Accounts', current: false }))
    const dialog = await screen.findByRole('dialog', { name: 'Save your changes?' })
    await userEvent.click(within(dialog).getByRole('button', { name: /^Save/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/accounts'))
    expect((await savedNow(accepted)).orderNotes.map((n) => n.note)).toEqual(['One more'])
  })

  it('says so when the order note could not be saved, and keeps what was typed', async () => {
    server.use(http.post('/api/proposals/:number/order-note', () => new HttpResponse(null, { status: 500 })))
    await open(accepted)
    const note = screen.getByRole('textbox', { name: 'Order Note' })
    await userEvent.type(note, 'Call first')
    await userEvent.click(button('Save Changes'))
    expect(await screen.findByText(/Couldn't save the note/)).toBeInTheDocument()
    expect(button('Try Again')).toBeEnabled()
    expect(note).toHaveValue('Call first')
  })

  it('lets an order that needs changes be submitted again', async () => {
    await open(flagged)
    expect(screen.getByRole('region', { name: /^Fix and Submit Again/ })).toBeInTheDocument()
    await userEvent.click(build().getByRole('button', { name: 'Submit Again' }))
    await confirm('Submit the order again?', 'Submit Again')
    expect((await savedNow(flagged)).proposal.orderStatus).toBe('Under Review')
  })

  it('keeps files with the site, and links or removes them without losing them', async () => {
    await open(created)
    const before = await savedNow(created)
    await userEvent.click(card('Files').getByRole('button', { name: 'Add Files' }))
    await addFile('Add Files', 'roof-plan.pdf')
    expect(await card('Files').findByRole('button', { name: 'roof-plan.pdf' })).toBeInTheDocument()
    expect((await savedNow(created)).siteFiles).toHaveLength(before.siteFiles.length + 1)

    // Off the proposal, but still with the site.
    await userEvent.click(card('Files').getByRole('button', { name: 'roof-plan.pdf' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Remove from Proposal' }))
    await confirm('Remove this file from the proposal?', 'Remove')
    await waitFor(async () => expect(await fileNames(created)).not.toContain('roof-plan.pdf'))
    expect((await savedNow(created)).siteFiles.map((f) => f.name)).toContain('roof-plan.pdf')

    await userEvent.click(card('Files').getByRole('button', { name: 'Link Site Files' }))
    const dialog = await screen.findByRole('dialog', { name: 'Link Site Files' })
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /^roof-plan.pdf/ }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(await card('Files').findByRole('button', { name: 'roof-plan.pdf' })).toBeInTheDocument()
  }, 20_000)

  it('puts a utility bill added to the account on the order by itself', async () => {
    const { accountNumber, siteNumber } = accepted
    await fetch(new URL(`/api/accounts/${accountNumber}/files`, window.location.origin), {
      method: 'POST',
      body: JSON.stringify({
        siteNumber,
        files: [
          { name: 'march-bill.pdf', utility: true },
          { name: 'house.jpg', utility: false },
        ],
      }),
    })
    await open(accepted)
    expect(steps().getByText('march-bill.pdf')).toBeInTheDocument()
    expect(steps().queryByText('house.jpg')).not.toBeInTheDocument()
  })

  it('adds files from the steps, which start out blank', async () => {
    const before = await savedNow(accepted)
    await fetch(new URL(`/api/proposals/${accepted.proposalNumber}/link-files`, window.location.origin), {
      method: 'POST',
      body: JSON.stringify({ ids: [] }),
    })
    await open(accepted)
    expect(steps().queryByRole('list', { name: 'Order Files' })).not.toBeInTheDocument()
    await userEvent.click(steps().getByRole('button', { name: 'Add Files' }))
    await addFile('Add Files', 'bill.pdf')
    expect(await steps().findByText('bill.pdf')).toBeInTheDocument()
    const { siteFiles } = await savedNow(accepted)
    expect(siteFiles).toHaveLength(before.siteFiles.length + 1)
    expect(siteFiles.map((f) => f.name)).toContain('bill.pdf')
  })

  it('cancels after asking, and takes the order with it', async () => {
    await open(accepted)
    await userEvent.click(steps().getByRole('button', { name: 'Cancel Proposal' }))
    await confirm('Cancel this proposal?', 'Cancel Proposal')
    expect((await screen.findAllByText('Canceled')).length).toBeGreaterThan(0)
    const orders = await get<Order[]>('/api/orders')
    expect(orders.some((o) => o.proposalNumber === accepted.proposalNumber)).toBe(false)
  })

  it('stays as it was, and says so, when a change fails', async () => {
    server.use(http.post('/api/proposals/:number/accept', () => new HttpResponse(null, { status: 500 })))
    await open(created)
    await choose('Actions for Plan A', 'Accept Proposal')
    const dialog = await screen.findByRole('dialog', { name: 'Accept Plan A?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel Other and Accept' }))
    expect(await within(dialog).findByText(/Couldn't accept the plan/)).toBeInTheDocument()
    expect((await savedNow(created)).proposal.status).toBe('Created')
  })

  it.each([canceled, submitted])('can’t be edited once $status', async (proposal) => {
    const { router } = renderRoute(`${pageOf(proposal)}/edit`)
    await screen.findByRole('heading', { level: 1, name: proposal.proposalName })
    expect(router.state.location.pathname).toBe(pageOf(proposal))
  })
})

describe("The top card's buttons", () => {
  it.each([
    [created, ['More']],
    [accepted, ['More']],
    [submitted, ['More']],
    [canceled, ['More']],
  ])('has what live has for $status', async (proposal, buttons) => {
    await open(proposal)
    // Nothing is waiting to be saved, so there's no bar at the bottom.
    expect(screen.queryByRole('group', { name: 'Form actions' })).not.toBeInTheDocument()
    expect(
      footer()
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(buttons)
  })

  it('has the rest of what live has under More', async () => {
    const { router } = await open(accepted)
    await userEvent.click(button('More actions'))
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual([
      'Design Request Support',
      'Request Site Survey',
      'Copy Proposal',
      'Cancel Proposal',
      'View History',
      'View Design Guidelines',
      'View Financing Matrix',
      'Back to Account',
    ])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Back to Account' }))
    await waitFor(() => expect(router.state.location.pathname).toMatch(/\/details$/))
  })

  it.each([created, accepted, submitted])('can cancel it from More while $status', async (proposal) => {
    await open(proposal)
    await choose('More actions', 'Cancel Proposal')
    await confirm('Cancel this proposal?', 'Cancel Proposal')
    expect((await screen.findAllByText('Canceled')).length).toBeGreaterThan(0)
    await userEvent.click(button('More actions'))
    expect(await screen.findByRole('menuitem', { name: 'Back to Account' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Cancel Proposal' })).not.toBeInTheDocument()
  })

  it('asks for a design', async () => {
    await open(created)
    await choose('More actions', 'Design Request')
    const request = await screen.findByRole('dialog', { name: 'Design Request' })
    await userEvent.click(within(request).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(request).not.toBeInTheDocument())
  })
})

describe("The cards' options", () => {
  const window_ = async (name: string) => within(await screen.findByRole('dialog', { name }))
  const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  const plans = () => screen.queryByRole('table', { name: 'Plans' })

  it('has its fields open, and saves in place. A new system clears the plans', async () => {
    const { router } = await open(created)
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    const qty = () => screen.getByRole('textbox', { name: /^Qty/ })
    expect(qty()).toHaveValue(String(created.panelQty))
    await userEvent.clear(qty())
    await userEvent.type(qty(), '30')
    expect(screen.getByText(/clears the current plans/)).toBeInTheDocument()
    await userEvent.click(button('Cancel'))
    expect(qty()).toHaveValue(String(created.panelQty))
    expect(screen.queryByRole('group', { name: 'Form actions' })).not.toBeInTheDocument()

    await userEvent.clear(qty())
    await userEvent.click(button('Save Changes'))
    expect(await screen.findByText('Enter how many panels')).toBeInTheDocument()
    await userEvent.type(qty(), '30')
    await userEvent.click(button('Save Changes'))
    expect(await screen.findByText('Saved. Generate the plans again for new prices.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(pageOf(created))
    expect(screen.queryByRole('group', { name: 'Form actions' })).not.toBeInTheDocument()
    expect(plans()).not.toBeInTheDocument()

    await generatePlans()
    expect(await screen.findByRole('table', { name: 'Plans' })).toBeInTheDocument()
    expect((await savedNow(created)).proposal).toMatchObject({ status: 'Created', panelQty: 30 })
  })

  it("has the account page's notes, saved on their own, to pin, change and delete", async () => {
    await open(created)
    const notes = () => within(screen.getByRole('region', { name: 'Internal Notes' }))
    await userEvent.click(notes().getByRole('button', { name: 'Add Note' }))
    const add = await window_('Add Note')
    await userEvent.type(add.getByRole('textbox', { name: /^Note/ }), 'Ask about the gate')
    await userEvent.click(add.getByRole('checkbox', { name: /^Pin it/ }))
    await userEvent.click(add.getByRole('button', { name: 'Add Note' }))
    await closed()
    const added = await notes().findByRole('button', { name: 'Ask about the gate' })
    const row = within(added.closest('tr')!)
    expect(row.getByText('Pinned')).toBeInTheDocument()
    expect(row.getByRole('link', { name: created.proposalNumber })).toBeInTheDocument()
    // Nothing on the proposal itself is waiting to be saved.
    expect(screen.queryByRole('group', { name: 'Form actions' })).not.toBeInTheDocument()

    await userEvent.click(added)
    const change = await window_('Proposal Note')
    await userEvent.type(change.getByRole('textbox', { name: /^Note/ }), ' code')
    await userEvent.click(change.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(change.getByRole('button', { name: 'Done' })).toBeEnabled())
    await userEvent.click(change.getByRole('button', { name: 'Done' }))
    await closed()
    await userEvent.click(await notes().findByRole('button', { name: 'Ask about the gate code' }))
    await userEvent.click((await window_('Proposal Note')).getByRole('button', { name: 'Delete' }))
    await userEvent.click((await window_('Delete this note?')).getByRole('button', { name: 'Delete Note' }))
    await closed()
    await waitFor(() => expect(notes().queryByText('Ask about the gate code')).not.toBeInTheDocument())
  })

  it("keeps the plans when only the name, picture or what's shown change", async () => {
    await open(created)
    await userEvent.click(button('Edit Proposal Name'))
    const name = await window_('Proposal Name')
    const field = name.getByRole('textbox', { name: /^Proposal Name/ })
    await userEvent.clear(field)
    await userEvent.type(field, 'With a new name')
    await userEvent.click(name.getByRole('button', { name: 'Save' }))
    await closed()
    expect(screen.getByRole('heading', { level: 1, name: 'With a new name' })).toBeInTheDocument()
    await userEvent.click(card('Proposal Information').getByRole('checkbox', { name: 'STF Buyout' }))
    expect(screen.queryByText(/clears the current plans/)).not.toBeInTheDocument()
    await openBuild()
    await userEvent.upload(
      build().getByRole('group', { name: 'Design image' }).parentElement!.querySelector('input')!,
      new File(['x'], 'roof.png', { type: 'image/png' }),
    )
    expect(await build().findByRole('img', { name: 'Uploaded design' })).toBeInTheDocument()

    await userEvent.click(button('Save Changes'))
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Form actions' })).not.toBeInTheDocument())
    const { content, plans: kept } = await savedNow(created)
    expect(content).toMatchObject({ proposalName: 'With a new name' })
    expect(content.show).toContain('stfBuyout')
    expect(content.designImage).toMatch(/^data:image\/png/)
    expect(kept).toHaveLength(4)
    expect(plans()).toBeInTheDocument()
  }, 20_000)

  it('asks about unsaved changes before a plan is accepted', async () => {
    await open(created)
    const qty = screen.getByRole('textbox', { name: /^Qty/ })
    const change = async () => {
      await userEvent.clear(qty)
      await userEvent.type(qty, '30')
      await choose('Actions for Plan A', 'Accept Proposal')
    }
    await change()
    await confirm('Save your changes?', 'Discard')
    expect(qty).toHaveValue(String(created.panelQty))
    const accept = await window_('Accept Plan A?')
    await userEvent.click(accept.getByRole('button', { name: 'Back' }))
    await closed()

    // Saving takes the plans away, so there's none to accept.
    await change()
    await confirm('Save your changes?', 'Save')
    expect(await screen.findByText('Saved. Generate the plans again for new prices.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect((await savedNow(created)).proposal.status).toBe('Draft')
  })

  it('keeps the place of a removed plan and brings it back as it was', async () => {
    await open(created)
    const now = async () => {
      const { plans, removedPlans } = await savedNow(created)
      const letters = (some: typeof plans) => some.map((p) => p.letter).join('')
      return [letters(plans), letters(removedPlans)]
    }
    // The one with credit checks stays.
    expect(screen.queryByRole('button', { name: 'Remove Plan A' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('combobox', { name: 'Plan Type for Plan C' }))
    await userEvent.click(await screen.findByRole('option', { name: 'EnFin' }))
    expect(await screen.findByText('Plan C updated.')).toBeInTheDocument()

    await userEvent.click(button('Remove Plan C'))
    const add = await screen.findByRole('button', { name: 'Add Plan C' })
    expect(add).toHaveFocus()
    expect(add).toHaveAccessibleDescription(/^EnFin: /)
    // Its column is still there.
    const table = within(screen.getByRole('table', { name: 'Plans' }))
    expect(table.getAllByRole('columnheader').map((h) => h.textContent.match(/Plan \w/)?.[0])).toEqual([
      'Plan A',
      'Plan B',
      'Plan C',
      'Plan D',
    ])
    expect(await now()).toEqual(['ABD', 'C'])

    // They come back in order.
    await userEvent.click(button('Remove Plan B'))
    expect(await screen.findByRole('button', { name: 'Add Plan B' })).toBeEnabled()
    expect(button('Add Plan C')).toBeDisabled()
    expect(button('Add Plan C')).toHaveAccessibleDescription('Add Plan B first')
    await userEvent.click(button('Add Plan B'))
    await userEvent.click(await screen.findByRole('button', { name: 'Remove Plan B' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add Plan B' }))
    await waitFor(() => expect(button('Add Plan C')).toBeEnabled())
    await userEvent.click(button('Add Plan C'))
    expect(await screen.findByRole('combobox', { name: 'Plan Type for Plan C' })).toHaveTextContent('EnFin')
    expect(await now()).toEqual(['ABCD', ''])
  }, 20_000)

  it('keeps the plans you picked, and those you removed, when they are generated again', async () => {
    await open(created)
    await userEvent.click(screen.getByRole('combobox', { name: 'Plan Type for Plan B' }))
    await userEvent.click(await screen.findByRole('option', { name: 'EnFin' }))
    expect(await screen.findByText('Plan B updated.')).toBeInTheDocument()
    await userEvent.click(button('Remove Plan D'))
    expect(await screen.findByText('Plan D removed.')).toBeInTheDocument()

    const qty = screen.getByRole('textbox', { name: /^Qty/ })
    await userEvent.clear(qty)
    await userEvent.type(qty, '30')
    await userEvent.click(button('Save Changes'))
    expect(await screen.findByText('Saved. Generate the plans again for new prices.')).toBeInTheDocument()
    await generatePlans()
    expect(await screen.findByRole('combobox', { name: 'Plan Type for Plan B' })).toHaveTextContent('EnFin')
    expect(button('Add Plan D')).toBeInTheDocument()
  }, 20_000)

  it("has live's rows, in its order, in groups", async () => {
    await open(created)
    const table = within(screen.getByRole('table', { name: 'Plans' }))
    expect(table.getAllByRole('rowheader').map((h) => h.textContent)).toEqual([
      ...['Plan', 'Plan Type', 'Plan Name', 'Credit Status', 'Proposal'],
      ...['Cost', 'System Cost', 'Promotional Discount', 'System Gross Cost', 'Price Per Watt', 'kWh Cost'],
      ...['Payment', 'Initial Investment', 'Amount Financed', 'Monthly Payment'],
      ...['Monthly Payment (ITC Unpaid)', 'Term (Months)', 'APR (%)'],
      ...['Incentives', 'All Incentives', 'Rebate', 'Allowance'],
      ...['Net Cost', 'Commission', 'Special Disc', 'System Net Cost'],
    ])
    // Its status is up with the plan's name.
    for (const top of table.getAllByRole('columnheader')) expect(top).toHaveTextContent(/Not Sent$/)
  })

  it("has live's actions, with what can't be done yet grayed out", async () => {
    await open(created)
    const actions = async (letter: string) => {
      await userEvent.click(button(`Actions for Plan ${letter}`))
      const items = await screen.findAllByRole('menuitem')
      const names = items.map((i) => [i.textContent, i.getAttribute('aria-disabled') !== 'true'])
      await userEvent.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
      return names
    }
    const every = [
      ['Preview / Share / Print Proposal', true],
      ['Accept Proposal', true],
      ['Installation Agreement', false],
      ['Utility Packet', false],
      ['Submit Order', false],
      ['Cancel Proposal', true],
      ['Go to Financing Company Website', true],
    ]
    expect(await actions('B')).toEqual(every)
    // Only Plan A includes credit checks.
    expect(await actions('A')).toEqual([...every, ['Perform Credit Check', true], ['Credit Overview', false]])
  })

  it('says what a shared plan still needs', async () => {
    await open(created)
    await userEvent.click(button('View Plan A'))
    await userEvent.click(await screen.findByRole('button', { name: 'Share' }))
    const share = within(await screen.findByRole('dialog', { name: 'Share Plan A' }))
    await userEvent.clear(share.getByRole('textbox', { name: /^Subject/ }))
    for (const phone of share.getAllByRole('checkbox', { checked: true })) await userEvent.click(phone)
    await userEvent.click(share.getByRole('button', { name: 'Send Email and Text' }))
    expect(share.getByText('Enter a subject')).toBeInTheDocument()
    expect(share.getByText('Pick at least one number')).toBeInTheDocument()
    // Neither is asked for once both are off.
    await userEvent.click(share.getByRole('switch', { name: 'Send Email' }))
    await userEvent.click(share.getByRole('switch', { name: 'Send Text' }))
    await userEvent.click(share.getByRole('button', { name: 'Send Email' }))
    expect(share.getByText('Turn on Email or Text to share the plan.')).toBeInTheDocument()
    expect((await savedNow(created)).plans[0].status).not.toBe('Sent')
  })

  it('sends a credit application, and shows where it stands', async () => {
    await open(created)
    await choose('Actions for Plan A', 'Perform Credit Check')
    await confirm('Perform Credit Check', 'Send Application')
    const table = within(screen.getByRole('table', { name: 'Plans' }))
    expect(await table.findByText('Application Sent')).toBeInTheDocument()
    await choose('Actions for Plan A', 'Credit Overview')
    const overview = await window_('Credit Overview')
    expect(overview.getByText('Application Sent')).toBeInTheDocument()
  })

  it("opens the finance company's own website", async () => {
    const opened = vi.spyOn(window, 'open').mockReturnValue(null)
    await open(created)
    await choose('Actions for Plan A', 'Go to Financing Company Website')
    await waitFor(() =>
      expect(opened).toHaveBeenCalledWith('https://www.credithuman.com', '_blank', 'noopener,noreferrer'),
    )
    opened.mockRestore()
  })

  it('hides every plan but A, and shows them again as they were', async () => {
    await open(created)
    const before = (await savedNow(created)).plans
    await userEvent.click(button('Hide All Plans'))
    expect(await screen.findByRole('button', { name: 'Show All Plans' })).toBeInTheDocument()
    expect((await savedNow(created)).plans.map((p) => p.letter)).toEqual(['A'])
    expect(button('Add Plan B')).toBeEnabled()
    await userEvent.click(button('Show All Plans'))
    expect(await screen.findByRole('button', { name: 'Hide All Plans' })).toBeInTheDocument()
    expect((await savedNow(created)).plans).toEqual(before)
  })

  it('keeps a plan the customer already has', async () => {
    await open(created)
    await choose('Actions for Plan B', 'Preview / Share / Print Proposal')
    const preview = within(await screen.findByRole('dialog', { name: 'Plan B Proposal' }))
    await userEvent.click(preview.getByRole('button', { name: 'Share' }))
    const share = within(await screen.findByRole('dialog', { name: 'Share Plan B' }))
    // Only the one that's on goes out.
    await userEvent.click(share.getByRole('switch', { name: 'Send Text' }))
    await confirm('Share Plan B', 'Send Email')
    expect(await screen.findByText('Plan B shared by email.')).toBeInTheDocument()
    await userEvent.click(preview.getByRole('button', { name: 'Close' }))
    await closed()
    await waitFor(() => expect(button('Remove Plan B')).toBeDisabled())
    expect(button('Remove Plan C')).toBeEnabled()
  })

  it('asks for a company where Settings has no plan', async () => {
    const record = findProposal(created.proposalNumber)!
    keepProposal({ ...record, plans: record.plans.slice(0, 3) })
    await open(created)
    await userEvent.click(button('Add Plan D'))
    const plan = await window_('Add Plan D')
    await userEvent.click(plan.getByRole('button', { name: 'Save' }))
    expect(plan.getByText('Pick a plan type')).toBeInTheDocument()
    await userEvent.click(plan.getByRole('combobox', { name: /^Plan Type/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Solar Topps' }))
    await userEvent.click(plan.getByRole('button', { name: 'Save' }))
    await closed()
    expect(screen.getByText('Plan D saved.')).toBeInTheDocument()
  })

  it('has no options to change it once accepted', async () => {
    await open(accepted)
    // The account's own card above still has its buttons.
    const options =
      /^(Edit (?!Details|account)|Add \/ Modify|Add (Array|Notes|Allowance|Discount|Plan)|Remove|Generate)/
    expect(screen.queryAllByRole('button', { name: options })).toEqual([])
    expect(
      card('Proposal Information').getByRole('list', { name: 'Proposal Information' }),
    ).toHaveTextContent('Proposal Name: shown')
    expect(button('View Plan A')).toBeInTheDocument()
  })
})

it('shows the customer their proposal, without the commission', async () => {
  renderRoute(`/proposal/${created.proposalNumber}/A`)
  expect(await screen.findByRole('heading', { level: 1, name: created.name })).toBeInTheDocument()
  expect(screen.getByRole('main')).not.toHaveTextContent(/commission/i)
  const seen = await get<object>(`/api/proposals/${created.proposalNumber}/customer/A`)
  expect(JSON.stringify(seen)).not.toMatch(/commission|baseCost/i)
})

it('opens old links to the edit form on the proposal', async () => {
  const { router } = renderRoute(`${pageOf(created)}/edit`)
  expect(await screen.findByRole('textbox', { name: /^Qty/ })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(pageOf(created))
})

describe('The rules', () => {
  const blank = startingForm(systemSettings.own.residential, catalog, [])
  const content: NewProposal = {
    ...proposalFromForm(blank, 'Tesla 7.6 kW (sample)'),
    kind: 'service',
    allowances: [{ type: 'Solar', amount: 250 }],
    batteries: [{ id: 'b1', qty: 2 }],
    downPayment: 1500,
    existingCustomer: false,
  }

  it('reads a saved proposal back the way it was written', () => {
    expect(proposalFromForm(formFromProposal(content), content.inverterModel)).toEqual(content)
  })

  it('lists only plans that were picked in Settings', () => {
    const plans = makePlans(content, [
      { company: '', name: '' },
      { company: 'Solar Topps', name: 'Purchase (sample)' },
    ])
    expect(plans).toEqual([expect.objectContaining({ letter: 'B', monthlyPayment: null, apr: null })])
  })

  it('asks about financing only when the plan is financed', () => {
    const titles = (termMonths: number | null) => acknowledgementGroups({ termMonths }).map((g) => g.title)
    expect(titles(240)).toContain('Financing')
    expect(titles(null)).not.toContain('Financing')
  })

  it('asks for equipment before plans', () => {
    const record = findProposal(created.proposalNumber)!
    const draft = {
      ...savedSample(record),
      proposal: { ...record.proposal, status: 'Draft' as const },
    }
    expect(proposalStep(draft).action).toBe('generate')
    expect(proposalStep({ ...draft, equipment: [] }).action).toBe('edit')
    // Solar needs its panels, not only a battery.
    const solar = { ...draft, content: { ...draft.content, kind: 'solar' as const } }
    const battery = { part: 'Battery', name: 'Home battery', qty: 1 }
    expect(proposalStep({ ...solar, equipment: [battery] }).action).toBe('edit')
    const addOn = { ...draft, equipment: [], content: { ...draft.content, kind: 'addOn' as const } }
    expect(proposalStep(addOn).text).not.toContain('panels')
  })
})

describe('The new layout', () => {
  afterEach(() => localStorage.clear())
  const region = (name: string) => screen.getByRole('region', { name })
  async function openNew(p: Proposal) {
    const view = await open(p)
    await switchLayout()
    return view
  }

  it('puts the map and a tile for each part beside the system and its cost', async () => {
    await openNew(created)
    expect(screen.getByRole('tab', { name: 'Proposal' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('complementary', { name: 'Your Build' })).not.toBeInTheDocument()
    const tiles = within(screen.getByRole('list', { name: 'Proposal parts' }))
    expect(tiles.getAllByRole('listitem').map((t) => t.firstChild?.firstChild?.textContent)).toEqual([
      'Panels + Inverters',
      'Battery',
      'Adders',
      'Main Service',
      'Warranties',
      'Allowances',
      'Down Payment + Rebates',
      'Proposal Name',
    ])
    expect(region('System summary')).toHaveTextContent('Annual Usage')
    expect(region('Cost')).toHaveTextContent('System PPW')
    expect(screen.getByRole('img', { name: /^Map preview: / })).toBeInTheDocument()
  })

  it("opens a part's window from its tile", async () => {
    await openNew(created)
    await userEvent.click(screen.getByRole('button', { name: /^(Edit|Add) Battery$/ }))
    expect(await screen.findByRole('dialog', { name: 'Battery' })).toBeInTheDocument()
  })

  it('changes the commission in its own window', async () => {
    await openNew(created)
    await userEvent.click(button('Edit Commission'))
    const window_ = within(await screen.findByRole('dialog', { name: 'Commission' }))
    const lumpSum = window_.getByRole('textbox', { name: /^Lump Sum/ })
    expect(lumpSum).toHaveValue('1500')
    await userEvent.clear(lumpSum)
    await userEvent.type(lumpSum, '1700')
    await userEvent.click(window_.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect((await savedNow(created)).content.commissionLumpSum).toBe(1700)
  })

  it('keeps commission hidden until asked, and hides every cost on Hide Cost', async () => {
    await openNew(created)
    expect(region('Cost')).toHaveTextContent('COS per watt••••')
    await userEvent.click(button('Show Commission'))
    expect(region('Cost')).not.toHaveTextContent('••••')
    await userEvent.click(card('Cost').getByRole('button', { name: 'Hide Cost' }))
    expect(card('Cost').getAllByText('Hidden').length).toBeGreaterThan(0)
  })

  it('has the plans on their own tab', async () => {
    await openNew(created)
    expect(screen.queryByRole('region', { name: 'Plans' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: /^Plans/ }))
    expect(screen.getByRole('tab', { name: /^Plans/ })).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByRole('region', { name: 'Plans' })).toBeInTheDocument()
  })

  it('opens an accepted proposal on its Order tab', async () => {
    await openNew(accepted)
    expect(screen.getByRole('tab', { name: 'Order' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('region', { name: 'Submit Order' })).toBeInTheDocument()
  })

  it('stays on for the next proposal, and Classic is one click away', async () => {
    const { unmount } = await openNew(created)
    unmount()
    await open(canceled)
    expect(screen.queryByRole('switch', { name: 'New Layout' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^(Edit|Add) Battery$/ })).not.toBeInTheDocument()
    const toggle = await layoutItem()
    expect(toggle).toBeChecked()
    await userEvent.click(toggle)
    expect(await screen.findByRole('complementary', { name: 'Your Build' })).toBeInTheDocument()
  })

  it('asks about unsaved changes before it switches', async () => {
    await open(created)
    const qty = screen.getByRole('textbox', { name: /^Qty/ })
    await userEvent.clear(qty)
    await userEvent.type(qty, '30')
    await switchLayout()
    await confirm('Save your changes?', 'Keep Editing')
    expect(qty).toHaveValue('30')
    await switchLayout()
    await confirm('Save your changes?', 'Discard')
    expect(await screen.findByRole('list', { name: 'Proposal parts' })).toBeInTheDocument()
  })
})
