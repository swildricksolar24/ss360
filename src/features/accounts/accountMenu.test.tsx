import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { accountDetail, accounts, proposals, sites } from '../../mocks/data/dealer'
import { accountLink, pickSite } from '../../test/accountMenu'
import { renderRoute } from '../../test/renderRoute'

const several = accounts.find((a) => a.siteCount === 3)!
const [first, second] = sites.filter((s) => s.accountNumber === several.accountNumber)
const menu = () => screen.queryByRole('navigation', { name: 'Account' })
const at = (siteNumber: string) => proposals.filter((p) => p.siteNumber === siteNumber).length
const keepsSite = (siteNumber: string) => new RegExp(`site=${siteNumber}(#|$)`)

describe('Account menu', () => {
  it('counts the site on screen, and every link keeps that site', async () => {
    renderRoute(`/accounts/${several.accountNumber}/details?site=${second.siteNumber}`)
    await screen.findByRole('heading', { level: 1, name: several.name })
    expect(accountLink('Proposals')).toHaveAccessibleName(`Proposals (${at(second.siteNumber)})`)
    // On the single page, everything but Activity Log and List is a part of it.
    const links = within(menu()!).getAllByRole('link').slice(1)
    expect(links).toHaveLength(13)
    expect(links.filter((link) => link.getAttribute('href')?.startsWith('#'))).toHaveLength(11)
    expect(accountLink('Site List')).toHaveAttribute(
      'href',
      expect.stringMatching(keepsSite(second.siteNumber)),
    )

    // From List, every link opens the single page at its part, for the same site.
    await userEvent.click(accountLink('Site List'))
    await screen.findByRole('table', { name: 'Sites' })
    for (const link of within(menu()!).getAllByRole('link').slice(1))
      expect(link).toHaveAttribute('href', expect.stringMatching(keepsSite(second.siteNumber)))
    expect(accountLink(/^Utility(,|$)/)).toHaveAttribute(
      'href',
      `/accounts/${several.accountNumber}/details?site=${second.siteNumber}#details-utility`,
    )

    await pickSite(new RegExp(first.siteNumber))
    expect(accountLink('Proposals')).toHaveAccessibleName(`Proposals (${at(first.siteNumber)})`)
    expect(accountLink('Orders')).toHaveAccessibleName(/needs changes$/)
  })

  it('leaves the site out of the links when there is only one', async () => {
    const single = accounts.find(
      (a) => a.siteCount === 1 && proposals.some((p) => p.accountNumber === a.accountNumber),
    )!
    const { router } = renderRoute(`/accounts/${single.accountNumber}/details`)
    await screen.findByRole('heading', { level: 1, name: single.name })
    const files = accountDetail(single.accountNumber)!.files.length
    expect(accountLink('Files')).toHaveAccessibleName(`Files (${files})`)
    expect(accountLink('Files')).toHaveAttribute('href', '#account-files')
    const proposal = proposals.find((p) => p.accountNumber === single.accountNumber)!
    await router.navigate(`/accounts/${single.accountNumber}/proposals/${proposal.proposalNumber}`)
    await screen.findByRole('heading', { level: 1, name: proposal.proposalName })
    // The proposal's menu goes back the same way.
    expect(screen.getByRole('link', { name: 'Back to Account' })).toHaveAttribute(
      'href',
      `/accounts/${single.accountNumber}/proposals`,
    )
  })

  it('shows how filled in each Details card is, and counts the contacts', async () => {
    renderRoute(`/accounts/${several.accountNumber}/details?site=${second.siteNumber}`)
    await screen.findByRole('form', { name: 'Project Details' })
    expect(accountLink('Address')).toHaveAccessibleName(/^Address, (complete|partly filled, \d+ of \d+)$/)
    // The account holder signs until someone else is picked, and one signee is all it needs.
    expect(accountLink('Utility Packet')).toHaveAccessibleName('Utility Packet, complete')
    expect(accountLink('Main Service')).toHaveAccessibleName(/^Main Service, /)
    // Contacts and referrals are counted, with no circle.
    const contacts = accountDetail(several.accountNumber)!.contacts.length
    expect(accountLink('Contacts')).toHaveAccessibleName(`Contacts (${contacts})`)
    // Every item has an icon.
    for (const link of within(menu()!).getAllByRole('link', { name: /^(?!Back to Accounts)/ }))
      expect(link.querySelector('svg')).not.toBeNull()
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
    await screen.findByRole('heading', { level: 1, name: proposal.proposalName })
    // A proposal has a menu of its own, and so does its form.
    expect(menu()).not.toBeInTheDocument()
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
