import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { sectionsFor } from '../app/navigation'
import { accountPath, proposalPath } from '../lib/paths'
import { dealershipOf } from '../mocks/data/dealerships'
import { designRequests } from '../mocks/data/designRequests'
import { every } from '../mocks/data/everyDealer'
import { findProposal } from '../mocks/data/proposalStore'
import { holdDown } from '../test/hold'
import { renderRoute } from '../test/renderRoute'
import { sampleAccounts } from './auth/sampleAccounts'
import { rememberUser, signedInUser } from './auth/signedInUser'
import { openRequests } from '../test/accountRequests'

const asOffice = () => rememberUser('olive.porter@example.com')
const h1 = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name })
const dialog = (name: string | RegExp) => screen.findByRole('dialog', { name })
const table = (name: string) => screen.findByRole('table', { name })
const press = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
async function fromMenu(of: string, item: string) {
  await press(`Actions for ${of}`)
  await userEvent.click(await screen.findByRole('menuitem', { name: item }))
}
const search = async (text: string) => userEvent.type(await screen.findByRole('searchbox'), text)

describe('who is signed in', () => {
  it('can be picked on the login page, dealer or office', async () => {
    const { router } = renderRoute('/login')
    await press('Sign in as')
    await screen.findAllByRole('menuitem')
    for (const { name, role } of sampleAccounts)
      expect(screen.getByRole('menuitem', { name: new RegExp(name) })).toHaveTextContent(role)
    await userEvent.click(screen.getByRole('menuitem', { name: /Olive Porter/ }))
    expect(await screen.findByLabelText('Email')).toHaveValue('olive.porter@example.com')
    await press('Sign In')
    expect(await screen.findByRole('button', { name: /Orders Pending Review/ })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/dashboard')
    expect(signedInUser().role).toBe('Order Processor Admin')
  })

  it('gives the office its own menu', async () => {
    asOffice()
    renderRoute('/dashboard')
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    // Its work comes first: Pipeline, then Customer. Icons are named by aria-label.
    expect(nav.getAllByRole('link').map((l) => l.getAttribute('aria-label'))).toEqual([
      'Dashboard',
      'Installer Chat',
      'Request',
      'Orders',
      'Sales',
      'Accounts',
      'Sites',
      'Proposals',
      'Reports',
      'Resources',
      'Users',
      'Settings',
    ])
  })

  it('counts orders waiting for review and requests nobody has started', async () => {
    asOffice()
    renderRoute('/dashboard')
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    await waitFor(() =>
      expect(nav.getByRole('link', { name: 'Orders' })).toHaveAccessibleDescription(
        /^\d+ orders? waiting for review$/,
      ),
    )
    const fresh = designRequests().filter((r) => r.request.status === 'New').length
    expect(nav.getByRole('link', { name: 'Request' })).toHaveAccessibleDescription(
      `${fresh} new ${fresh === 1 ? 'request' : 'requests'}`,
    )
  })

  it("sends the dealer home from the office's /chat", async () => {
    const { router } = renderRoute('/chat')
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
  })

  it("gives the dealer their own Requests, not the office's", async () => {
    renderRoute('/requests')
    expect(await screen.findByRole('table', { name: 'Design Requests' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'In Progress' })).not.toBeInTheDocument()
  })

  it('keeps User Details to the office, and every section open for it', async () => {
    const { router } = renderRoute('/users/U1')
    await waitFor(() => expect(router.state.location.pathname).toBe('/users'))
    expect(sectionsFor('Order Processor Admin')).toHaveLength(11)
  })

  it('never shows a dealer another dealership', async () => {
    const paths = ['accounts', 'sites', 'proposals', 'orders']
    const read = async () =>
      Promise.all(
        paths.map(async (path) => {
          const rows = (await (await fetch(`/api/${path}`)).json()) as { accountNumber: string }[]
          return new Set(rows.map((r) => dealershipOf(r.accountNumber).id))
        }),
      )
    for (const ids of await read()) expect([...ids]).toEqual(['D1001'])
    const [elsewhere] = every.accounts.filter((a) => dealershipOf(a.accountNumber).id === 'D1002')
    expect((await fetch(`/api/accounts/${elsewhere.accountNumber}`)).status).toBe(404)
    for (const path of [
      'dealers',
      'design-requests',
      'chat/people',
      'chat/campaigns',
      'office-dashboard',
      'processors',
    ])
      expect((await fetch(`/api/${path}`)).status).toBe(403)
    asOffice()
    for (const ids of await read()) expect(ids.size).toBe(3)
  })
})

describe('Request', () => {
  beforeEach(asOffice)
  const waiting = () => designRequests().find((r) => r.request.status === 'New')!.request

  it('starts a design, which moves the request on', async () => {
    const { requestNumber } = waiting()
    renderRoute('/requests')
    await userEvent.click(await screen.findByRole('link', { name: requestNumber }))
    const window = within(await dialog('Proposal Design Request'))
    expect(await window.findByText('Request Information')).toBeInTheDocument()
    await userEvent.click(window.getByRole('button', { name: 'Start Design' }))
    expect(await screen.findByText(/Design started/)).toBeInTheDocument()
    await userEvent.click(window.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('tab', { name: /^New/ })).toHaveTextContent('2')
    await userEvent.click(screen.getByRole('tab', { name: /^In Progress/ }))
    expect(await screen.findByRole('link', { name: requestNumber })).toBeInTheDocument()
  })

  it('shows the status of every request, on every tab', async () => {
    renderRoute('/requests')
    for (const [tab, statuses] of [
      [/^New/, ['New']],
      [/^In Progress/, ['In Progress']],
      [/^Completed/, ['Completed', 'Canceled']],
    ] as const) {
      await userEvent.click(await screen.findByRole('tab', { name: tab }))
      const table = within(screen.getByRole('table'))
      const at = table.getByRole<HTMLTableCellElement>('columnheader', { name: 'Status' }).cellIndex
      const rows = table.getAllByRole('row').slice(1)
      expect(rows.length).toBeGreaterThan(0)
      for (const row of rows) expect(statuses).toContain(row.children[at].textContent)
    }
  })

  it('cancels a request after asking', async () => {
    const { requestNumber } = waiting()
    renderRoute('/requests')
    await fromMenu(requestNumber, 'Cancel')
    await userEvent.click(
      within(await dialog('Cancel Design Request')).getByRole('button', { name: 'Proceed' }),
    )
    await waitFor(() =>
      expect(designRequests().find((r) => r.request.requestNumber === requestNumber)!.request.status).toBe(
        'Canceled',
      ),
    )
  })

  it("is finished by Design Complete on the request's proposal", async () => {
    const { request } = designRequests().find(
      (r) => r.request.status === 'In Progress' && r.request.proposalNumber,
    )!
    const { proposal } = findProposal(request.proposalNumber)!
    renderRoute(proposalPath(proposal))
    const complete = async () => {
      await userEvent.click(await screen.findByRole('button', { name: 'More actions' }))
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Design Complete' }))
    }
    if (proposal.designStatus !== 'Completed') {
      await complete()
      await userEvent.click(
        within(await dialog('Design Complete')).getByRole('button', { name: 'Mark Complete' }),
      )
      expect(await screen.findByText('Design marked complete.')).toBeInTheDocument()
      expect(
        designRequests().find((r) => r.request.requestNumber === request.requestNumber)!.request.status,
      ).toBe('Completed')
    }
    await complete()
    expect(await screen.findByText(/has already been performed/)).toBeInTheDocument()
  })
})

describe('the lists, for the office', () => {
  beforeEach(asOffice)

  it.each([
    [
      '/accounts',
      'Accounts',
      ['Account #', 'Name', 'Email', 'Phone', 'Account Rep', 'Source', 'Last Modified', 'Status'],
    ],
    [
      '/sites',
      'Sites',
      ['Site #', 'Name', 'Address', 'Site Lead Status', 'Account Rep', 'Type', 'Last Modified'],
    ],
    [
      '/proposals',
      'Proposals',
      [
        'Proposal #',
        'Account Rep',
        'Type',
        'Status',
        'Proposal Name',
        'Design Status',
        'Agreement',
        'Utility Packet',
        'Order Status',
        'Last Modified',
      ],
    ],
    [
      '/users',
      'Users',
      ['Dealer ID', 'User Name', 'Dealer Company', 'Email', 'Phone', 'Role', 'Modified', 'Status'],
    ],
  ])("%s has live's columns", async (path, name, columns) => {
    renderRoute(path)
    const headers = within(await table(name)).getAllByRole('columnheader')
    expect(headers.map((h) => h.textContent).filter((t) => columns.includes(t!))).toEqual(columns)
  })

  it("changes a site's status, and deletes it, from its row", async () => {
    // One without an order or an accepted proposal, so it can be deleted.
    const site = every.sites.find(
      (s) =>
        !every.proposals.some(
          (p) => p.siteNumber === s.siteNumber && (p.orderStatus || p.status === 'Accepted'),
        ),
    )!
    renderRoute('/sites')
    await search(site.siteNumber)
    await fromMenu(site.siteNumber, 'Update Site Status')
    const window = within(await dialog('Update Site Status'))
    await userEvent.click(window.getByRole('combobox', { name: /Site Status/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Contacted' }))
    await userEvent.click(window.getByRole('button', { name: 'Update' }))
    expect(await screen.findByText(`Site ${site.siteNumber} is now Contacted.`)).toBeInTheDocument()

    await fromMenu(site.siteNumber, 'Delete')
    await holdDown(
      within(await dialog(`Delete Site ${site.siteNumber}?`)).getByRole('button', { name: 'Delete Site' }),
    )
    expect(await screen.findByText(`Site ${site.siteNumber} deleted.`)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: site.siteNumber })).not.toBeInTheDocument()
  })

  it('narrows the sales report to one dealer', async () => {
    renderRoute('/reports')
    await userEvent.click(await screen.findByRole('combobox', { name: 'Dealer' }))
    const options = await screen.findAllByRole('option')
    expect(options.length).toBeGreaterThan(3)
    const all = every.projects.filter((p) => p.approvedOn.startsWith('2026-12')).length
    const [, first] = options
    const theirs = every.projects.filter(
      (p) => p.approvedOn.startsWith('2026-12') && p.dealer === first.textContent,
    ).length
    expect(theirs).toBeLessThan(all)
    await userEvent.click(first)
    expect(await screen.findByText('Projects')).toBeInTheDocument()
    expect(screen.getByText(String(theirs), { selector: 'p, span, div' })).toBeInTheDocument()
  })
})

describe('an account, for the office', () => {
  beforeEach(asOffice)

  it("has the office's buttons, and marks a survey complete", async () => {
    const [account] = every.accounts
    renderRoute(accountPath(account.accountNumber, 'details'))
    await h1(account.name)
    for (const name of ['Add Proposal', 'Add Site'])
      expect((await screen.findAllByText(name))[0]).toBeInTheDocument()
    const requests = await openRequests()
    expect(requests.getAllByRole('menuitem').map((item) => item.getAttribute('aria-label'))).toEqual([
      'Survey Request',
      'Site Survey Complete',
      'STF Credit Check',
    ])
    expect(screen.queryByText('Design Studio')).not.toBeInTheDocument()
    await userEvent.click(requests.getByRole('menuitem', { name: 'Site Survey Complete' }))
    await userEvent.click(
      within(await dialog('Site Survey Complete')).getByRole('button', { name: 'Mark Complete' }),
    )
    expect(await screen.findByText(/Site survey marked complete/)).toBeInTheDocument()
  })
})

describe('Users, for the office', () => {
  beforeEach(asOffice)

  it('opens a dealer, and signs in as them', async () => {
    const { router } = renderRoute('/users')
    await fromMenu('Rafe Winslow', 'View')
    await h1('User Details')
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('User Details')
    expect((await screen.findAllByText('Copperline Energy (sample)')).length).toBeGreaterThan(0)
    await press('Login as Dealer')
    await userEvent.click(
      within(await dialog('Login as Rafe Winslow?')).getByRole('button', { name: 'Login as Dealer' }),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
    expect(signedInUser()).toMatchObject({ role: 'Dealer', dealerId: 'D1002', name: 'Rafe Winslow' })
    expect(await h1(/Rafe$/)).toBeInTheDocument()
  })

  it('filters by status, and activates someone locked', async () => {
    renderRoute('/users')
    await userEvent.click(await screen.findByRole('combobox', { name: 'Status' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Locked' }))
    expect(await screen.findByText('Tess Arden')).toBeInTheDocument()
    expect(screen.queryByText('Marlow Finch')).not.toBeInTheDocument()
    await fromMenu('Tess Arden', 'Activate')
    await userEvent.click(
      within(await dialog('Activate Tess Arden?')).getByRole('button', { name: 'Activate' }),
    )
    await waitFor(() => expect(screen.queryByText('Tess Arden')).not.toBeInTheDocument())
    await userEvent.click(screen.getByRole('button', { name: 'Clear All' }))
    expect(await screen.findByText('Tess Arden')).toBeInTheDocument()
  })

  it('deactivates a dealer and sends a reset link', async () => {
    renderRoute('/users')
    await fromMenu('Ivy Calder', 'Reset Password')
    await userEvent.click(
      within(await dialog(/password reset link/)).getByRole('button', { name: 'Send Link' }),
    )
    expect(await screen.findByText(/Password reset link sent to/)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await fromMenu('Ivy Calder', 'Deactivate')
    await userEvent.click(
      within(await dialog('Deactivate Ivy Calder?')).getByRole('button', { name: 'Deactivate' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Actions for Ivy Calder' })).not.toBeInTheDocument(),
    )
  })
})

describe('Chat, for the office', () => {
  beforeEach(asOffice)

  it('lists people, and opens a conversation', async () => {
    const { router } = renderRoute('/chat')
    const people = within(await screen.findByRole('region', { name: 'People' }))
    expect(people.getByText('Favorites (2)')).toBeInTheDocument()
    await userEvent.click(people.getByRole('button', { name: 'Mention' }))
    expect(people.getAllByRole('listitem')).toHaveLength(1)
    await userEvent.click(people.getByRole('link', { name: /Dana Dealer/ }))
    expect(router.state.location.search).toBe('?person=U1')
    const conversation = within(screen.getByRole('region', { name: 'Conversation' }))
    expect(await conversation.findByText(/I will ask the homeowner today/)).toBeInTheDocument()
    await userEvent.type(conversation.getByRole('textbox', { name: /message/i }), 'Looks good now{Enter}')
    expect(await conversation.findByText('Looks good now')).toBeInTheDocument()
  })

  it('sends one message to several people, each in their own chat', async () => {
    const { router } = renderRoute('/chat')
    const people = within(await screen.findByRole('region', { name: 'People' }))
    const button = people.getByRole('button', { name: 'Message Multiple Contacts' })
    await userEvent.click(button)
    const picker = within(await screen.findByRole('dialog', { name: 'Select Contacts' }))
    expect(picker.getByRole('button', { name: 'Create Message' })).toBeDisabled()
    const search = picker.getByRole('searchbox')
    for (const name of ['Nell Hathaway', 'Ivy Calder', 'Otis Marlowe']) {
      await userEvent.clear(search)
      await userEvent.type(search, name)
      await userEvent.click(picker.getByRole('checkbox', { name: new RegExp(name) }))
    }
    // Clearing the search is part of picking, so it leaves the picks alone.
    await userEvent.click(picker.getByRole('button', { name: 'Clear All' }))
    expect(search).toHaveValue('')
    expect(picker.getByText('Contacts Selected: 3')).toBeInTheDocument()
    await userEvent.click(picker.getByRole('button', { name: 'Create Message' }))

    const conversation = within(screen.getByRole('region', { name: 'Conversation' }))
    await conversation.findByRole('heading', { name: 'Campaign 2' })
    await waitFor(() => expect(button).toBeDisabled())
    await userEvent.click(conversation.getByRole('button', { name: 'Remove Otis Marlowe' }))
    await userEvent.click(conversation.getByRole('button', { name: 'Change campaign name' }))
    const naming = within(await screen.findByRole('dialog', { name: 'Campaign Name' }))
    await userEvent.clear(naming.getByRole('textbox'))
    await userEvent.click(naming.getByRole('button', { name: 'Update Campaign Name' }))
    expect(naming.getByText('Enter a campaign name.')).toBeInTheDocument()
    await userEvent.type(naming.getByRole('textbox'), 'New forms')
    await userEvent.click(naming.getByRole('button', { name: 'Update Campaign Name' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await userEvent.type(
      conversation.getByRole('textbox', { name: 'Message' }),
      'The new forms are here{Enter}',
    )
    expect(await screen.findByText('Message sent to 2 contacts.')).toBeInTheDocument()
    expect(router.state.location.search).toBe('')

    await userEvent.click(await people.findByRole('link', { name: /New forms/ }))
    expect(await conversation.findByText('The new forms are here')).toBeInTheDocument()
    expect(conversation.getAllByRole('listitem').map((i) => i.textContent)).toEqual([
      expect.stringContaining('Nell Hathaway'),
      expect.stringContaining('Ivy Calder'),
    ])
    await userEvent.click(people.getByRole('link', { name: /^Nell Hathaway/ }))
    expect(await conversation.findByText('Only the signed agreement. No utility packet.')).toBeInTheDocument()
    expect(conversation.getByText('The new forms are here')).toBeInTheDocument()
  })

  it('keeps an unsent message to several people while looking at another chat', async () => {
    renderRoute('/chat')
    const people = within(await screen.findByRole('region', { name: 'People' }))
    const start = async () =>
      userEvent.click(people.getByRole('button', { name: 'Message Multiple Contacts' }))
    const createMessage = async () =>
      userEvent.click(await screen.findByRole('button', { name: 'Create Message' }))
    await start()
    await userEvent.click((await screen.findAllByRole('checkbox', { name: /Dana Dealer/ }))[0])
    await createMessage()
    const conversation = within(screen.getByRole('region', { name: 'Conversation' }))
    await userEvent.type(await conversation.findByRole('textbox', { name: 'Message' }), 'Half a mess')
    await userEvent.click(people.getByRole('link', { name: /Rafe Winslow/ }))
    await conversation.findByRole('heading', { name: 'Rafe Winslow' })
    await start()
    await createMessage()
    expect(await conversation.findByRole('textbox', { name: 'Message' })).toHaveValue('Half a mess')
    await userEvent.click(conversation.getByRole('button', { name: 'Remove Dana Dealer' }))
    expect(conversation.getByText('You need to add contacts to send a message.')).toBeInTheDocument()
    expect(conversation.queryByRole('textbox', { name: 'Message' })).not.toBeInTheDocument()
  })

  it('lists Campaigns only among all chats', async () => {
    renderRoute('/chat')
    const people = within(await screen.findByRole('region', { name: 'People' }))
    expect(await people.findByText('Campaigns (1)')).toBeInTheDocument()
    await userEvent.click(people.getByRole('button', { name: 'Unread' }))
    expect(people.queryByText('Campaigns (1)')).not.toBeInTheDocument()
  })
})
