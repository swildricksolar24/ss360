import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { every } from '../../mocks/data/everyDealer'
import { proposals } from '../../mocks/data/dealer'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'
import { rememberUser } from '../auth/signedInUser'

const sent = proposals.filter((p) => p.status === 'Sent')
const [open] = sent
const accepted = proposals.find((p) => p.status === 'Accepted')!
const link = (number: string) => screen.queryByRole('link', { name: number })
const press = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
async function show(status: string) {
  await userEvent.click(screen.getByRole('combobox', { name: 'Status' }))
  await userEvent.click(await screen.findByRole('option', { name: status }))
}
const hide = (...proposalNumbers: string[]) =>
  fetch('/api/proposals/hidden', { method: 'POST', body: JSON.stringify({ proposalNumbers, hidden: true }) })
/** Ticks those proposals, searching for each, then clears the search. */
async function tick(...numbers: string[]) {
  const search = await screen.findByRole('searchbox')
  for (const number of numbers) {
    await userEvent.clear(search)
    await userEvent.type(search, number)
    await userEvent.click(screen.getByRole('checkbox', { name: `Select ${number}` }))
  }
  await userEvent.clear(search)
}
const item = (name: string) => screen.findByRole('menuitem', { name })

describe('hiding a proposal', () => {
  it('takes it out of the list, and its filter brings it back', async () => {
    renderRoute('/proposals')
    await userEvent.type(await screen.findByRole('searchbox'), open.proposalNumber)
    await userEvent.click(screen.getByRole('checkbox', { name: `Select ${open.proposalNumber}` }))
    await press(`Hide ${open.proposalNumber}`)
    expect(await screen.findByText(/hidden\. Find it under/)).toBeInTheDocument()
    expect(link(open.proposalNumber)).not.toBeInTheDocument()
    expect(screen.getByText(`${proposals.length - 1} total`)).toBeInTheDocument()
    expect(screen.queryByText('1 selected')).not.toBeInTheDocument()
    // Not under its own status either.
    await show('Sent')
    expect(link(open.proposalNumber)).not.toBeInTheDocument()

    await show('Hidden')
    expect(link(open.proposalNumber)).toBeInTheDocument()
    await press(`Show ${open.proposalNumber}`)
    expect(await screen.findByText(/is back in the list/)).toBeInTheDocument()
    expect(link(open.proposalNumber)).not.toBeInTheDocument()
    await show('All')
    expect(link(open.proposalNumber)).toBeInTheDocument()
  })

  it('can be undone', async () => {
    renderRoute('/proposals')
    await userEvent.type(await screen.findByRole('searchbox'), open.proposalNumber)
    await press(`Hide ${open.proposalNumber}`)
    await press('Undo')
    await waitFor(() => expect(link(open.proposalNumber)).toBeInTheDocument())
  })

  it("isn't for accepted ones", async () => {
    renderRoute('/proposals')
    await userEvent.type(await screen.findByRole('searchbox'), accepted.proposalNumber)
    expect(screen.getByRole('button', { name: `Hide ${accepted.proposalNumber}` })).toBeDisabled()
    expect((await hide(accepted.proposalNumber)).status).toBe(409)
  })

  it('says so when it fails, and leaves the proposal', async () => {
    server.use(http.post('/api/proposals/hidden', () => new HttpResponse(null, { status: 500 })))
    renderRoute('/proposals')
    await userEvent.type(await screen.findByRole('searchbox'), open.proposalNumber)
    await press(`Hide ${open.proposalNumber}`)
    expect(await screen.findByText(/Couldn't hide the proposal/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
    expect(link(open.proposalNumber)).toBeInTheDocument()
  })

  it('works on several at once, from "Actions"', async () => {
    const [one, two] = sent.map((p) => p.proposalNumber)
    const list = async () => (await (await fetch('/api/proposals')).json()) as typeof proposals
    const hiddenNow = async () => (await list()).filter((p) => p.hidden).map((p) => p.proposalNumber)
    renderRoute('/proposals')
    await tick(one, two)
    await press('Actions (2)')
    expect(await item('Show')).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(await item('Hide'))
    expect(await screen.findByText('2 proposals hidden. Find them under Status: Hidden.')).toBeInTheDocument()
    expect((await hiddenNow()).sort()).toEqual([one, two].sort())
    expect(await screen.findByRole('button', { name: 'Actions' })).toBeInTheDocument()

    await show('Hidden')
    for (const number of [one, two])
      await userEvent.click(screen.getByRole('checkbox', { name: `Select ${number}` }))
    await press('Actions (2)')
    expect(await item('Hide')).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(await item('Show'))
    expect(await screen.findByText('2 proposals are back in the list.')).toBeInTheDocument()
    expect(await hiddenNow()).toEqual([])
  })

  it('says why "Hide" is off, and hides all of them or none', async () => {
    renderRoute('/proposals')
    await press('Actions')
    expect(await screen.findByText('Check one or more proposals first')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    await tick(open.proposalNumber, accepted.proposalNumber)
    await press('Actions (2)')
    expect(await screen.findByText("Accepted proposals can't be hidden")).toBeInTheDocument()
    expect(await item('Hide')).toHaveAttribute('aria-disabled', 'true')

    expect((await hide(open.proposalNumber, accepted.proposalNumber)).status).toBe(409)
    const list = (await (await fetch('/api/proposals')).json()) as typeof proposals
    expect(list.some((p) => p.hidden)).toBe(false)
  })

  it("is in the office's row menu", async () => {
    rememberUser('olive.porter@example.com')
    const active = new Set(every.accounts.filter((a) => a.status === 'Active').map((a) => a.accountNumber))
    const { proposalNumber } = every.proposals.find(
      (p) => p.status === 'Sent' && active.has(p.accountNumber),
    )!
    const choose = async (item: string) => {
      await press(`Actions for ${proposalNumber}`)
      await userEvent.click(await screen.findByRole('menuitem', { name: item }))
    }
    renderRoute('/proposals')
    await userEvent.type(await screen.findByRole('searchbox'), proposalNumber)
    await choose('Hide')
    await waitFor(() => expect(link(proposalNumber)).not.toBeInTheDocument())
    await show('Hidden')
    await choose('Show')
    await waitFor(() => expect(link(proposalNumber)).not.toBeInTheDocument())
    await show('All')
    expect(link(proposalNumber)).toBeInTheDocument()
  })

  it("isn't for a DRM, as on live", async () => {
    rememberUser('sam.whitaker@example.com')
    const theirs = (await (await fetch('/api/proposals')).json()) as typeof proposals
    const answer = await hide(theirs.find((p) => p.status === 'Sent')!.proposalNumber)
    expect(answer.status).toBe(403)
  })
})
