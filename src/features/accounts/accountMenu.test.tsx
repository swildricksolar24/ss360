import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { accountDetail, accounts, proposals, sites } from '../../mocks/data/dealer'
import { accountLink } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'

const several = accounts.find((a) => a.siteCount === 3)!
const [first, second] = sites.filter((s) => s.accountNumber === several.accountNumber)
const menu = () => screen.queryByRole('navigation', { name: 'Account' })
const at = (siteNumber: string) => proposals.filter((p) => p.siteNumber === siteNumber).length

describe('Account menu', () => {
  it('counts the site on screen, and every link keeps that site', async () => {
    renderRoute(`/accounts/${several.accountNumber}/details?site=${second.siteNumber}`)
    await screen.findByRole('heading', { level: 1, name: several.name })
    // The first link leaves the account.
    expect(accountLink('Proposals')).toHaveAccessibleName(`Proposals (${at(second.siteNumber)})`)
    for (const link of within(menu()!).getAllByRole('link').slice(1))
      expect(link).toHaveAttribute('href', expect.stringMatching(new RegExp(`site=${second.siteNumber}$`)))

    await userEvent.click(screen.getByRole('combobox', { name: /^Property address/ }))
    await userEvent.click(await screen.findByRole('option', { name: new RegExp(first.siteNumber) }))
    expect(accountLink('Proposals')).toHaveAccessibleName(`Proposals (${at(first.siteNumber)})`)
    expect(accountLink('Orders')).toHaveAccessibleName(/needs changes$/)
  })

  it('leaves the site out of the links when there is only one', async () => {
    const single = accounts.find((a) => a.siteCount === 1)!
    renderRoute(`/accounts/${single.accountNumber}/details`)
    await screen.findByRole('heading', { level: 1, name: single.name })
    const files = accountDetail(single.accountNumber)!.files.length
    expect(accountLink('Files')).toHaveAccessibleName(`Files (${files})`)
    expect(accountLink('Files')).toHaveAttribute('href', `/accounts/${single.accountNumber}/files`)
  })

  it('shows only on the pages of an account', async () => {
    const { router } = renderRoute(`/accounts/${several.accountNumber}/notes`)
    await screen.findByRole('table', { name: 'Notes' })
    expect(menu()).toBeInTheDocument()
    await router.navigate('/accounts')
    await screen.findByRole('table', { name: 'Accounts' })
    expect(menu()).not.toBeInTheDocument()
    const [proposal] = proposals
    const page = `/accounts/${proposal.accountNumber}/proposals`
    await router.navigate(`${page}/${proposal.proposalNumber}`)
    await screen.findByRole('heading', { level: 2, name: proposal.proposalName })
    expect(accountLink('Proposals')).toHaveAttribute('aria-current', 'page')
    // The proposal form has the page to itself.
    await router.navigate(`${page}/new?site=${proposal.siteNumber}`)
    // Loads four things first, which can take a while on a busy computer.
    await screen.findByRole('heading', { level: 1, name: 'Add Proposal' }, { timeout: 5000 })
    expect(menu()).not.toBeInTheDocument()
  })

  it('is not there for an account that does not exist', async () => {
    renderRoute('/accounts/C9999999/details')
    await screen.findByText(/Couldn't load this account/, {}, { timeout: 3000 })
    expect(menu()).not.toBeInTheDocument()
  })
})
