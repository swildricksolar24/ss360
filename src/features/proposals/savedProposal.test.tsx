import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import type { NewProposal, Order, Proposal, SavedProposal } from '../../api/types'
import { proposals, users } from '../../mocks/data/dealer'
import { proposalCatalog as catalog } from '../../mocks/data/proposalCatalog'
import { findProposal, makePlans } from '../../mocks/data/proposalStore'
import { systemSettings } from '../../mocks/data/settings'
import { server } from '../../mocks/node'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'
import { checklistGroups, isComplete } from './checklistQuestions'
import { formFromProposal, proposalFromForm, startingForm } from './newProposal'
import { proposalStep } from './savedProposal'

const sample = (test: (p: Proposal) => boolean) => proposals.find(test)!
const created = sample((p) => p.status === 'Created' && p.type === 'Solar')
const withBattery = sample((p) => p.status === 'Created' && Boolean(p.battery))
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
const step = () => card('Next step')
/** The tests' window is narrow, so the build panel starts folded. */
const openBuild = () => userEvent.click(button('Expand Your Build'))
const build = () => within(screen.getByRole('complementary', { name: 'Your Build' }))
/** The bar at the bottom of the page. */
const footer = () => within(screen.getByRole('group', { name: 'Proposal actions' }))
const get = async <T,>(path: string) =>
  (await (await fetch(new URL(path, window.location.origin))).json()) as T
const savedNow = (p: Proposal) => get<SavedProposal>(`/api/proposals/${p.proposalNumber}`)
async function choose(menu: string, item: string) {
  await userEvent.click(button(menu))
  await userEvent.click(await screen.findByRole('menuitem', { name: item }))
}
async function confirm(title: string, label: string) {
  const dialog = await screen.findByRole('dialog', { name: title })
  await userEvent.click(within(dialog).getByRole('button', { name: label }))
  await waitFor(() => expect(dialog).not.toBeInTheDocument())
}
async function answerAll() {
  for (const yes of screen.getAllByRole('radio', { name: 'Yes' })) await userEvent.click(yes)
}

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

  it('compares the plans, with commission hidden until asked for', async () => {
    await open(created)
    expect(step().getByRole('heading', { name: 'Share a plan with the customer' })).toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'Plans' })
    expect(within(table).getAllByRole('columnheader')).toHaveLength(4)
    const commission = within(table).getByRole('row', { name: /^Commission/ })
    expect(commission).toHaveTextContent('*****')
    // One switch for the whole page.
    await userEvent.click(card('Plans').getByRole('button', { name: 'Show Commission' }))
    expect(commission).toHaveTextContent('$1,500.00')
    expect(card('Price').getByRole('row', { name: /^Extra Cost/ })).toHaveTextContent('$1,500.00')
    // Plan D is bought outright.
    expect(within(table).getByRole('row', { name: /^Amount Financed/ })).toHaveTextContent(/--$/)
  })

  it("has the live portal's cards, in its order", async () => {
    const names = () =>
      within(screen.getByRole('main'))
        .getAllByRole('region')
        .map((r) => r.getAttribute('aria-label') ?? within(r).getAllByRole('heading')[0].textContent)
    const cards = [
      'System',
      'Battery',
      'Adders',
      'Main Service',
      'Price',
      'Warranty',
      'Display in Proposal',
      'Notes',
    ]
    const { unmount } = await open(created)
    expect(names()).toEqual(['Next step', ...cards, 'Plans', 'Documents and order', 'Order Checklist'])
    unmount()
    await open(accepted)
    expect(names()).toEqual([
      'Next step',
      ...cards,
      'Accepted plan',
      'Documents and order',
      'Order Documents',
      'Order Checklist',
    ])
  })

  it('adds up what the system costs, and hides it when asked', async () => {
    await open(accepted)
    const { breakdown, productionKwh } = await savedNow(accepted)
    expect(breakdown.arrays.reduce((sum, a) => sum + a.qty, 0)).toBe(accepted.panelQty)
    expect(breakdown.arrays.reduce((sum, a) => sum + a.kw, 0)).toBeCloseTo(accepted.kwDc!)
    expect(breakdown.arrays.reduce((sum, a) => sum + a.kwh, 0)).toBe(productionKwh)
    const total = () => card('Adders').getByRole('row', { name: /^Total/ })
    expect(total()).toHaveTextContent('$1,100.00')
    await userEvent.click(button('Hide Costs'))
    expect(total()).toHaveTextContent('*****')
    expect(card('System').queryByText(/\$/)).not.toBeInTheDocument()
    await userEvent.click(button('Show Costs'))
    expect(total()).toHaveTextContent('$1,100.00')
  })

  it('lists the entire build beside the page, without prices, and folds away', async () => {
    await open(accepted)
    const { equipment } = await savedNow(accepted)
    await openBuild()
    for (const { name } of equipment) expect(build().getByText(name)).toBeInTheDocument()
    expect(build().queryByText(/\$/)).not.toBeInTheDocument()
    expect(build().getByRole('link', { name: /Design Studio/ })).toHaveAttribute('target', '_blank')
    // Its plans are settled.
    expect(build().queryByRole('button', { name: 'Generate Plans' })).not.toBeInTheDocument()
    await userEvent.click(build().getByRole('button', { name: 'Minimize Your Build' }))
    expect(build().queryByText(equipment[0].name)).not.toBeInTheDocument()
    await userEvent.click(build().getByRole('button', { name: 'Expand Your Build' }))
    expect(build().getByText(equipment[0].name)).toBeInTheDocument()
  })

  it('asks before the build panel replaces the plans', async () => {
    await open(created)
    await userEvent.click(build().getByRole('button', { name: 'Generate Plans' }))
    expect(await screen.findByRole('dialog', { name: 'Generate the plans again?' })).toBeInTheDocument()
  })

  it('switches the price and warranty tabs', async () => {
    await open(created)
    const pick = (name: string, tab: string) => userEvent.click(card(name).getByRole('tab', { name: tab }))
    await pick('Price', 'Extra')
    expect(card('Price').getByRole('row', { name: /^Permit Fees/ })).toBeInTheDocument()
    await pick('Price', 'Allowances')
    expect(card('Price').getByText('No allowances.')).toBeInTheDocument()
    expect(card('Display in Proposal').getByRole('checkbox', { name: 'Proposal Name' })).toBeChecked()
    expect(card('Warranty').getByRole('row', { name: /^Panel/ })).toHaveTextContent('25')
    await pick('Warranty', 'Installer Warranty')
    expect(card('Warranty').getByRole('row', { name: /^Racking/ })).toBeInTheDocument()
  })

  it('shares a plan, then accepts it, which starts the order', async () => {
    await open(created)
    await choose('Actions for Plan A', 'Share Proposal')
    await confirm('Share Plan A?', 'Share')
    expect(await step().findByText('Waiting for the customer to accept')).toBeInTheDocument()

    await choose('Actions for Plan B', 'Accept Proposal')
    await confirm('Accept Plan B?', 'Accept')
    expect(await step().findByText('Send the documents')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Accepted plan' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()

    const saved = await savedNow(created)
    expect(saved.plans.map((p) => p.letter)).toEqual(['B'])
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
    const submit = footer().getByRole('button', { name: 'Submit Order' })
    expect(submit).toBeDisabled()

    await userEvent.click(button('Send: Installation Agreement'))
    await confirm('Send the Installation Agreement?', 'Send')
    await userEvent.click(button('Send: Utility Packet'))
    await confirm('Send the Utility Packet?', 'Send')
    expect(screen.getAllByText('Out for Signature')).toHaveLength(2)
    expect(step().getByText('Finish the order checklist')).toBeInTheDocument()

    await answerAll()
    // Not until it's saved.
    expect(submit).toBeDisabled()
    await userEvent.click(button('Save Checklist'))
    await waitFor(() => expect(submit).toBeEnabled())
    expect(button('Save Checklist')).toBeDisabled()

    await userEvent.click(submit)
    // The documents are still out, which is allowed but worth knowing.
    expect(await screen.findByText(/Not signed yet: Installation Agreement and Utility Packet/)).toBeVisible()
    await confirm('Submit this order?', 'Submit Order')
    expect(await step().findByText('Nothing for you right now')).toBeInTheDocument()
    expect(screen.getAllByRole('radio')[0]).toBeDisabled()

    // The account shows the same.
    await act(() => router.navigate('/accounts/C1000130/details?site=130-0030-02'))
    await screen.findByRole('heading', { level: 1 })
    await userEvent.click(accountLink('Activity Log'))
    expect(screen.getByText('Proposal 130-0030-02-01 order submitted')).toBeInTheDocument()
  }, 20_000)

  it('keeps a half-finished checklist, and asks before leaving with unsaved answers', async () => {
    const { router } = await open(accepted)
    await userEvent.click(screen.getAllByRole('radio', { name: 'No' })[0])
    await userEvent.click(screen.getByRole('link', { name: 'Accounts', current: false }))
    const dialog = await screen.findByRole('dialog', { name: 'Save your changes?' })
    await userEvent.click(within(dialog).getByRole('button', { name: /^Save/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/accounts'))
    expect((await savedNow(accepted)).checklist.answers).toEqual({ recentPurchase: 'No' })
  })

  it('lets an order that needs changes be submitted again', async () => {
    await open(flagged)
    expect(step().getByText('The order needs changes')).toBeInTheDocument()
    await userEvent.click(footer().getByRole('button', { name: 'Submit Order' }))
    await confirm('Submit this order?', 'Submit Order')
    expect((await savedNow(flagged)).proposal.orderStatus).toBe('Under Review')
  })

  it('uploads order documents, and asks for at least one file', async () => {
    await open(accepted)
    await userEvent.click(button('Upload Documents'))
    const dialog = await screen.findByRole('dialog', { name: 'Upload Documents' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Upload' }))
    expect(within(dialog).getByText('Choose at least one file')).toBeInTheDocument()
    await userEvent.upload(
      dialog.querySelector<HTMLInputElement>('input[type=file]')!,
      new File(['x'], 'bill.pdf', { type: 'application/pdf' }),
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Upload' }))
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(screen.getByText('bill.pdf')).toBeInTheDocument()
  })

  it('cancels after asking, and takes the order with it', async () => {
    await open(accepted)
    await choose('More actions', 'Cancel Proposal')
    await confirm('Cancel this proposal?', 'Cancel Proposal')
    expect(await step().findByText('This proposal was canceled')).toBeInTheDocument()
    const orders = await get<Order[]>('/api/orders')
    expect(orders.some((o) => o.proposalNumber === accepted.proposalNumber)).toBe(false)
  })

  it('stays as it was, and says so, when a change fails', async () => {
    server.use(http.post('/api/proposals/:number/accept', () => new HttpResponse(null, { status: 500 })))
    await open(created)
    await choose('Actions for Plan A', 'Accept Proposal')
    const dialog = await screen.findByRole('dialog', { name: 'Accept Plan A?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Accept' }))
    expect(await within(dialog).findByText(/Couldn't accept the plan/)).toBeInTheDocument()
    expect((await savedNow(created)).proposal.status).toBe('Created')
  })

  it.each([canceled, submitted])('can’t be edited once $status', async (proposal) => {
    const { router } = renderRoute(`${pageOf(proposal)}/edit`)
    await screen.findByRole('heading', { level: 1, name: proposal.proposalName })
    expect(router.state.location.pathname).toBe(pageOf(proposal))
  })
})

describe('The footer', () => {
  it.each([
    [created, ['Design Request', 'More', 'Save']],
    [accepted, ['More', 'Save Checklist', 'Submit Order']],
    [submitted, ['More', 'Save Checklist', 'Submit Order']],
    [canceled, ['More']],
  ])('has what live has for $status', async (proposal, buttons) => {
    await open(proposal)
    expect(footer().getByRole('link', { name: 'Back' })).toBeInTheDocument()
    expect(
      footer()
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(buttons)
  })

  it('says which proposal it is, with the phone of its rep', async () => {
    await open(created)
    const rep = users.find((u) => u.name === created.accountRep)!
    const facts = () =>
      within(screen.getByRole('group', { name: 'Proposal actions' }))
        // Only wide pages show them, which there is no way to tell here.
        .getAllByRole('definition', { hidden: true })
        .map((d) => d.textContent)
    await waitFor(() =>
      expect(facts()).toEqual([
        created.proposalNumber,
        created.accountRep,
        rep.phone,
        created.name,
        created.status,
      ]),
    )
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

  it('asks for a design, and saves without touching the plans', async () => {
    await open(created)
    await userEvent.click(footer().getByRole('button', { name: 'Design Request' }))
    const request = await screen.findByRole('dialog', { name: 'Design Request' })
    await userEvent.click(within(request).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(request).not.toBeInTheDocument())
    await userEvent.click(footer().getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Proposal saved.')).toBeInTheDocument()
    expect((await savedNow(created)).plans).toHaveLength(4)
  })

  it('says so when the checklist could not be saved', async () => {
    server.use(http.post('/api/proposals/:number/checklist', () => new HttpResponse(null, { status: 500 })))
    await open(accepted)
    expect(button('Save Checklist')).toBeDisabled()
    await userEvent.click(screen.getAllByRole('radio', { name: 'No' })[0])
    await userEvent.click(button('Save Checklist'))
    expect(await screen.findAllByText(/Couldn't save the checklist/)).toHaveLength(2)
    expect(button('Save Checklist')).toBeEnabled()
  })
})

describe("The cards' options", () => {
  const window_ = async (name: string) => within(await screen.findByRole('dialog', { name }))
  const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  const plans = () => screen.queryByRole('table', { name: 'Plans' })

  it('changes the system in a window, which clears the plans', async () => {
    await open(created)
    await userEvent.click(button('Add Array'))
    const system = await window_('System')
    expect(system.getByText(/clears the current plans/)).toBeInTheDocument()
    // The new array has no panels yet.
    await userEvent.click(system.getByRole('button', { name: 'Save' }))
    expect(system.getByText('Enter how many panels')).toBeInTheDocument()
    await userEvent.type(system.getAllByRole('textbox', { name: /^Qty/ })[1], '10')
    await userEvent.click(system.getByRole('button', { name: 'Save' }))
    await closed()
    expect(screen.getByText('Saved. Generate the plans again for new prices.')).toBeInTheDocument()
    expect(plans()).not.toBeInTheDocument()
    const { content, proposal } = await savedNow(created)
    expect(content.arrays).toHaveLength(2)
    expect(proposal).toMatchObject({ status: 'Draft', panelQty: created.panelQty! + 10 })
  })

  it('adds items from the whole catalog, and edits only the ones already there', async () => {
    await open(created)
    const before = (await savedNow(created)).content.adders
    await userEvent.click(button('Add / Modify: Adders'))
    let adders = await window_('Adders')
    const unticked = adders.getAllByRole('checkbox', { checked: false })
    await userEvent.click(unticked[0])
    await userEvent.click(adders.getByRole('button', { name: 'Save' }))
    await closed()
    expect((await savedNow(created)).content.adders).toHaveLength(before.length + 1)

    await userEvent.click(button('Edit Adders'))
    adders = await window_('Adders')
    expect(adders.getAllByRole('checkbox')).toHaveLength(before.length + 1)
    for (const item of adders.getAllByRole('checkbox')) await userEvent.click(item)
    await userEvent.click(adders.getByRole('button', { name: 'Save' }))
    await closed()
    expect(card('Adders').getByText('No adders.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit Adders' })).not.toBeInTheDocument()
  })

  it('adds an allowance and a discount from their tabs', async () => {
    await open(created)
    await userEvent.click(card('Price').getByRole('tab', { name: 'Allowances' }))
    await userEvent.click(button('Add Allowance'))
    const allowances = await window_('Allowances')
    await userEvent.click(allowances.getByRole('button', { name: 'Save' }))
    expect(allowances.getByRole('textbox', { name: /^Amount/ })).toBeInvalid()
    await userEvent.click(allowances.getByRole('button', { name: 'Remove allowance 1' }))
    await userEvent.click(allowances.getByRole('button', { name: 'Cancel' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }))
    await closed()

    await userEvent.click(card('Price').getByRole('tab', { name: 'Disc' }))
    await userEvent.click(button('Add Discount'))
    const payment = await window_('Payment and Discounts')
    await userEvent.type(payment.getByRole('textbox', { name: /^Dealer Discount/ }), '200')
    await userEvent.click(payment.getByRole('button', { name: 'Save' }))
    await closed()
    expect(card('Price').getByRole('row', { name: /^Dealer Discount/ })).toHaveTextContent('$200.00')
  })

  it("keeps the plans when only the name, notes or what's shown change", async () => {
    await open(created)
    await userEvent.click(button('Edit Proposal Name'))
    const name = await window_('Proposal Name')
    expect(name.queryByText(/clears the current plans/)).not.toBeInTheDocument()
    const field = name.getByRole('textbox', { name: /^Proposal Name/ })
    await userEvent.clear(field)
    await userEvent.type(field, 'With a new name')
    await userEvent.click(name.getByRole('button', { name: 'Save' }))
    await closed()
    expect(screen.getByRole('heading', { level: 1, name: 'With a new name' })).toBeInTheDocument()

    for (const text of ['First note', 'Second note']) {
      await userEvent.click(button('Add Notes'))
      const note = await window_('Add Notes')
      await userEvent.type(note.getByRole('textbox', { name: /^Note/ }), text)
      await userEvent.click(note.getByRole('button', { name: 'Add Notes' }))
      await closed()
    }
    expect(card('Notes').getByText(/First note\s+Second note/)).toBeInTheDocument()

    await userEvent.click(card('Display in Proposal').getByRole('checkbox', { name: 'STF Buyout' }))
    await waitFor(async () => expect((await savedNow(created)).content.show).toContain('stfBuyout'))
    const { content, plans: kept } = await savedNow(created)
    expect(content.note).toBe('First note\n\nSecond note')
    expect(kept).toHaveLength(4)
    expect(plans()).toBeInTheDocument()
  })

  it('unticks what the customer sees again if it could not be saved', async () => {
    server.use(http.post('/api/proposals/:number/content', () => new HttpResponse(null, { status: 500 })))
    await open(created)
    const box = card('Display in Proposal').getByRole('checkbox', { name: 'STF Buyout' })
    await userEvent.click(box)
    expect(await screen.findByText(/Couldn't save the change/)).toBeInTheDocument()
    expect(box).not.toBeChecked()
  })

  it('removes, adds and changes plans, then starts them over', async () => {
    await open(created)
    // The one with credit checks stays.
    expect(screen.queryByRole('button', { name: 'Remove Plan A' })).not.toBeInTheDocument()
    await userEvent.click(button('Remove Plan C'))
    await confirm('Remove Plan C?', 'Remove')
    const letters = async () => (await savedNow(created)).plans.map((p) => p.letter).join('')
    expect(await letters()).toBe('ABD')

    await userEvent.click(button('Add Plan C'))
    const plan = await window_('Add Plan C')
    await userEvent.click(plan.getByRole('button', { name: 'Save' }))
    expect(plan.getByText('Pick a company')).toBeInTheDocument()
    await userEvent.click(plan.getByRole('combobox', { name: /^Company/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Solar Topps' }))
    await userEvent.click(plan.getByRole('button', { name: 'Save' }))
    await closed()
    expect(await letters()).toBe('ABCD')
    expect((await savedNow(created)).plans[2]).toMatchObject({ company: 'Solar Topps', apr: null })

    // The company and plan are picked right in the plan's column.
    const inColumn = () => within(screen.getByRole('group', { name: 'Company and plan for Plan B' }))
    await userEvent.click(inColumn().getByRole('combobox', { name: /^Company/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'EnFin' }))
    expect(await screen.findByText('Plan B updated.')).toBeInTheDocument()
    expect(inColumn().getByRole('combobox', { name: /^Company/ })).toHaveTextContent('EnFin')
    expect((await savedNow(created)).plans[1].company).toBe('EnFin')

    await userEvent.click(card('Plans').getByRole('button', { name: 'Generate Plans' }))
    await confirm('Generate the plans again?', 'Generate Plans')
    expect((await savedNow(created)).plans[2].company).toBe('Sungage')
  }, 20_000)

  it("changes an array's system loss, which lowers its production", async () => {
    await open(created)
    const before = (await savedNow(created)).content.arrays[0]
    expect(before.losses).toBeUndefined()
    await userEvent.click(button('System Loss for Array 1: 14.08%'))
    const loss = await window_('Calculate System Loss')
    expect(loss.getByText('Estimated System Losses: 14.08%')).toBeInTheDocument()
    const shading = loss.getByRole('textbox', { name: /^Shading/ })
    await userEvent.clear(shading)
    await userEvent.type(shading, '120')
    await userEvent.click(loss.getByRole('button', { name: 'Save' }))
    expect(loss.getByText('Enter 0 to 100')).toBeInTheDocument()
    await userEvent.clear(shading)
    await userEvent.type(shading, '20')
    await userEvent.click(loss.getByRole('button', { name: 'Save' }))
    await closed()
    expect(button('System Loss for Array 1: 29.13%')).toBeInTheDocument()
    expect((await savedNow(created)).content.arrays[0].losses).toMatchObject({ shading: 20, soiling: 2 })
    // The plans' figures go by the production.
    expect(plans()).not.toBeInTheDocument()
  })

  it("changes a battery's warranty, the only equipment with a choice", async () => {
    await open(withBattery)
    await userEvent.click(button('Edit Equipment Warranty'))
    const warranty = await window_('Equipment Warranty')
    await userEvent.click(warranty.getByRole('combobox', { name: /^Battery/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Extended Parts & Labor' }))
    await userEvent.click(warranty.getByRole('button', { name: 'Save' }))
    await closed()
    expect(card('Warranty').getByRole('row', { name: /^Battery/ })).toHaveTextContent(
      'Extended Parts & Labor',
    )
    const { content } = await savedNow(withBattery)
    expect(content.extendedBatteries).toEqual([content.batteries[0].id])
  })

  it('checks the breaker against the main panel, and keeps the plans', async () => {
    await open(created)
    const service = () => card('Main Service')
    expect(service().getByText('40 AMP')).toBeInTheDocument()
    await userEvent.click(service().getByRole('button', { name: 'Backfeed Breaker' }))
    const ratings = await window_('Backfeed Breaker (AMP)')
    await userEvent.click(ratings.getByRole('combobox', { name: /^Main Service Panel/ }))
    await userEvent.click(await screen.findByRole('option', { name: '150 AMP' }))
    expect(ratings.getByText('30 AMP')).toBeInTheDocument()
    await userEvent.click(ratings.getByRole('button', { name: 'Save' }))
    await closed()
    expect(service().getByText('Over the Limit')).toBeInTheDocument()
    expect(plans()).toBeInTheDocument()
  })

  it('has no options to change it once accepted', async () => {
    await open(accepted)
    // The account's own card above still has its buttons.
    const options =
      /^(Edit (?!Details|account)|Add \/ Modify|Add (Array|Notes|Allowance|Discount|Plan)|Remove|Generate)/
    expect(screen.queryAllByRole('button', { name: options })).toEqual([])
    expect(card('Display in Proposal').getByRole('list', { name: 'Display in Proposal' })).toHaveTextContent(
      'Proposal Name: shown',
    )
    expect(button('View Proposal for Plan A')).toBeInTheDocument()
  })
})

describe('Editing a proposal', () => {
  it('keeps the plans when the form is saved with only a new name', async () => {
    const { router } = renderRoute(`${pageOf(created)}/edit`)
    const name = await screen.findByRole('textbox', { name: /^Proposal Name/ })
    await userEvent.type(name, ' again')
    await userEvent.click(button('Save Proposal'))
    await waitFor(() => expect(router.state.location.pathname).toBe(pageOf(created)), { timeout: 5000 })
    expect((await savedNow(created)).plans).toHaveLength(4)
  })

  it('opens with what was saved. Saving clears the plans, and they can be generated again', async () => {
    const { router } = await open(created)
    await userEvent.click(screen.getByRole('link', { name: 'Edit' }))
    await screen.findByRole('heading', { level: 1, name: 'Edit Proposal' })
    expect(screen.getByText(/clears the current plans/)).toBeInTheDocument()
    const qty = screen.getByRole('textbox', { name: /^Qty/ })
    expect(qty).toHaveValue(String(created.panelQty))
    await userEvent.clear(qty)
    await userEvent.type(qty, '30')
    await userEvent.click(button('Save Proposal'))

    await waitFor(() => expect(router.state.location.pathname).toBe(pageOf(created)), { timeout: 5000 })
    expect(await screen.findByText('Generate the plans')).toBeInTheDocument()
    expect(card('System').getByRole('row', { name: /^Subtotal/ })).toHaveTextContent(/^Subtotal30/)
    await openBuild()
    expect(build().getByText('× 30')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Plans' })).not.toBeInTheDocument()

    await userEvent.click(step().getByRole('button', { name: 'Generate Plans' }))
    expect(await screen.findByRole('table', { name: 'Plans' })).toBeInTheDocument()
    expect((await savedNow(created)).proposal).toMatchObject({ status: 'Created', panelQty: 30 })
  })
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
    expect(proposalFromForm(formFromProposal(content), content.inverterModel)).toEqual({
      ...content,
      note: '',
    })
  })

  it('lists only plans that were picked in Settings', () => {
    const plans = makePlans(content, [
      { company: '', name: '' },
      { company: 'Solar Topps', name: 'Purchase (sample)' },
    ])
    expect(plans).toEqual([expect.objectContaining({ letter: 'B', monthlyPayment: null, apr: null })])
  })

  it('asks about financing only when the plan is financed', () => {
    const count = (termMonths: number | null) =>
      checklistGroups({ termMonths }).flatMap((g) => g.questions).length
    expect(count(240)).toBe(7)
    expect(count(null)).toBe(6)
    expect(isComplete({}, undefined)).toBe(false)
  })

  it('asks for equipment before plans', () => {
    const record = findProposal(created.proposalNumber)!
    const draft = {
      ...record,
      signers: { agreement: '', utilityPacket: '' },
      proposal: { ...record.proposal, status: 'Draft' as const },
    }
    expect(proposalStep(draft).action).toBe('generate')
    expect(proposalStep({ ...draft, equipment: [] }).action).toBe('edit')
  })
})

describe('The new layout', () => {
  afterEach(() => localStorage.clear())
  const region = (name: string) => screen.getByRole('region', { name })
  async function openNew(p: Proposal) {
    const view = await open(p)
    await userEvent.click(screen.getByRole('switch', { name: 'New layout' }))
    return view
  }

  it('puts the map and a tile for each part beside the system and its cost', async () => {
    await openNew(created)
    expect(screen.getByRole('tab', { name: 'Proposal' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('complementary', { name: 'Your Build' })).not.toBeInTheDocument()
    const tiles = within(screen.getByRole('list', { name: 'Proposal parts' }))
    expect(tiles.getAllByRole('listitem').map((t) => t.firstChild?.firstChild?.textContent)).toEqual([
      'System',
      'Battery',
      'Adders',
      'Main Service',
      'Warranties',
      'Allowances',
      'Down Payment + Rebates',
      'Proposal Information',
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

  it('keeps commission hidden until asked, and hides every cost on Hide Cost', async () => {
    await openNew(created)
    expect(region('Cost')).toHaveTextContent('COS per watt••••')
    await userEvent.click(button('Show Commission'))
    expect(region('Cost')).not.toHaveTextContent('••••')
    await userEvent.click(card('Cost').getByRole('button', { name: 'Hide Cost' }))
    expect(card('Cost').getAllByText('Hidden').length).toBeGreaterThan(0)
  })

  it('has the plans on their own tab, and See the plans goes there', async () => {
    await openNew(created)
    expect(screen.queryByRole('region', { name: 'Plans' })).not.toBeInTheDocument()
    await userEvent.click(step().getByRole('button', { name: 'See the plans' }))
    expect(screen.getByRole('tab', { name: /^Plans/ })).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByRole('region', { name: 'Plans' })).toBeInTheDocument()
  })

  it('opens an accepted proposal on its Order tab', async () => {
    await openNew(accepted)
    expect(screen.getByRole('tab', { name: 'Order' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('region', { name: 'Documents and order' })).toBeInTheDocument()
  })

  it('stays on for the next proposal, and Classic is one click away', async () => {
    const { unmount } = await openNew(created)
    unmount()
    await open(canceled)
    const toggle = screen.getByRole('switch', { name: 'New layout' })
    expect(toggle).toBeChecked()
    expect(screen.queryByRole('button', { name: /^(Edit|Add) Battery$/ })).not.toBeInTheDocument()
    await userEvent.click(toggle)
    expect(screen.getByRole('complementary', { name: 'Your Build' })).toBeInTheDocument()
  })
})
