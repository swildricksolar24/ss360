import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { NewProposal, Order, Proposal, SavedProposal } from '../../api/types'
import { proposals } from '../../mocks/data/dealer'
import { proposalCatalog as catalog } from '../../mocks/data/proposalCatalog'
import { findProposal, makePlans } from '../../mocks/data/proposalStore'
import { systemSettings } from '../../mocks/data/settings'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'
import { checklistGroups, isComplete } from './checklistQuestions'
import { formFromProposal, proposalFromForm, startingForm } from './newProposal'
import { proposalStep } from './savedProposal'

const sample = (test: (p: Proposal) => boolean) => proposals.find(test)!
const created = sample((p) => p.status === 'Created' && p.type === 'Solar')
const accepted = sample((p) => p.proposalNumber === '130-0030-02-01')
const canceled = sample((p) => p.status === 'Canceled')
const submitted = sample((p) => p.orderStatus === 'Submitted')
const flagged = sample((p) => p.orderStatus === 'Requires Attention')

const pageOf = (p: Proposal) => `/accounts/${p.accountNumber}/proposals/${p.proposalNumber}`
async function open(p: Proposal) {
  const view = renderRoute(pageOf(p))
  await screen.findByRole('heading', { level: 1, name: p.proposalName })
  return view
}
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const step = () => within(screen.getByRole('region', { name: 'Next step' }))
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
  it('compares the plans, with commission hidden until asked for', async () => {
    await open(created)
    expect(step().getByRole('heading', { name: 'Share a plan with the customer' })).toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'Plans' })
    expect(within(table).getAllByRole('columnheader')).toHaveLength(4)
    const commission = within(table).getByRole('row', { name: /^Commission/ })
    expect(commission).toHaveTextContent('*****')
    await userEvent.click(button('Show commission'))
    expect(commission).toHaveTextContent('$1,500.00')
    // Plan D is bought outright.
    expect(within(table).getByRole('row', { name: /^Amount Financed/ })).toHaveTextContent(/--$/)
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
    const submit = button('Submit Order')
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
    expect(await screen.findByText(/order 130-0030-02-01\. You will hear back/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: /^Activity Log/ }))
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
    await userEvent.click(button('Submit Order'))
    await confirm('Submit this order?', 'Submit Order')
    expect((await savedNow(flagged)).proposal.orderStatus).toBe('Submitted')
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

describe('Editing a proposal', () => {
  it('opens with what was saved. Saving clears the plans, and they can be generated again', async () => {
    const { router } = await open(created)
    await userEvent.click(screen.getByRole('link', { name: 'Edit' }))
    await screen.findByRole('heading', { level: 1, name: 'Edit Proposal' })
    expect(screen.getByText(/Saving clears the current plans/)).toBeInTheDocument()
    const qty = screen.getByRole('textbox', { name: /^Qty/ })
    expect(qty).toHaveValue(String(created.panelQty))
    await userEvent.clear(qty)
    await userEvent.type(qty, '30')
    await userEvent.click(button('Save proposal'))

    await waitFor(() => expect(router.state.location.pathname).toBe(pageOf(created)), { timeout: 5000 })
    expect(await screen.findByText('Generate the plans')).toBeInTheDocument()
    expect(within(screen.getByLabelText('Proposal summary')).getByText('30')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Plans' })).not.toBeInTheDocument()

    await userEvent.click(button('Generate Plans'))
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
