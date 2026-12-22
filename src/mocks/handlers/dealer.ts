import { http, HttpResponse } from 'msw'
import type { AccountStatusChange, AccountTransfer } from '../../api/accounts'
import type {
  Account,
  AccountDetail,
  AccountNote,
  ActivityEntry,
  NewAccount,
  NewSite,
  NewUser,
  PortalRole,
  PortalUser,
  ProjectDetails,
  Site,
  UserDetail,
  UserUpdate,
} from '../../api/types'
import type { UserStatusChange } from '../../api/users'
import { signedInUser } from '../../features/auth/signedInUser'
import {
  accountDetail,
  accounts,
  dashboard,
  dashboardRows,
  resources,
  sales,
  salesReport,
  sites,
  users,
} from '../data/dealer'
import { areaChoices, detailsFromNewSite, detailsFromSite, siteFromDetails } from '../data/projectDetails'
import { currentOrders, currentProposals, resetProposals } from '../data/proposalStore'
import { softwareUpdates } from '../data/softwareUpdates'
import { utilitiesFor } from '../data/utilities'
import { newRolePermissions } from '../../features/users/permissions'
import { addRole, allRoles, savedSystemSettings } from './settings'

/** What has been changed since the page loaded. The sample data itself is never edited. */
const accountChanges = new Map<string, Partial<Account>>()
const newActivity = new Map<string, ActivityEntry[]>()
let newAccounts: Account[] = []
const newNotes = new Map<string, AccountNote[]>()
let newSites: Site[] = []
let newUsers: PortalUser[] = []
const userChanges = new Map<string, Partial<PortalUser>>()
/** By user id: the parts of Edit User that aren't in the list of users. */
const userExtras = new Map<string, Partial<Pick<UserDetail, 'defaults' | 'deactivateNotes'>>>()
/** By site number: details from Add Site, or saved on Project Details. */
const savedDetails = new Map<string, ProjectDetails>()
const siteChanges = new Map<string, Partial<Site>>()

const allAccounts = () => [...accounts, ...newAccounts]
export const findAccount = (accountNumber: unknown) =>
  allAccounts().find((a) => a.accountNumber === accountNumber)
const allUsers = () => [...users, ...newUsers].map((u) => ({ ...u, ...userChanges.get(u.id) }))

/** The dealer's own role isn't one of the roles they can give out. It can do everything. */
const ownerRole = (name: string): PortalRole => ({
  id: 'OWNER',
  name,
  permissions: { ...newRolePermissions, reports: ['read', 'write', 'delete'] },
  modified: new Date(0).toISOString(),
  status: 'Active',
})
const roleOf = (user: PortalUser) => allRoles().find((r) => r.name === user.role) ?? ownerRole(user.role)

function changeUser(id: string, change: Partial<PortalUser>) {
  userChanges.set(id, { ...userChanges.get(id), ...change, modified: new Date().toISOString() })
}
const allSites = () => [...sites, ...newSites].map((s) => ({ ...s, ...siteChanges.get(s.siteNumber) }))
const sitesOf = (accountNumber: string) => allSites().filter((s) => s.accountNumber === accountNumber)

export const findSite = (siteNumber: string) => allSites().find((s) => s.siteNumber === siteNumber)
export const detailsOf = (site: Site) => savedDetails.get(site.siteNumber) ?? detailsFromSite(site)

const proposalsOf = (accountNumber: string) =>
  currentProposals().filter((p) => p.accountNumber === accountNumber)
const ordersOf = (accountNumber: string) => currentOrders().filter((o) => o.accountNumber === accountNumber)

const current = (account: Account): Account => ({
  ...account,
  siteCount: sitesOf(account.accountNumber).length,
  proposalCount: proposalsOf(account.accountNumber).length,
  orderCount: ordersOf(account.accountNumber).length,
  ...accountChanges.get(account.accountNumber),
})

export function addActivity(account: Account, activity: string) {
  const earlier = newActivity.get(account.accountNumber) ?? []
  newActivity.set(account.accountNumber, [
    ...earlier,
    {
      id: `new-${earlier.length}`,
      activity,
      modifiedBy: current(account).accountRep,
      modifiedOn: new Date().toISOString(),
    },
  ])
}

/** A note about a proposal, by whoever is signed in. */
export function addNote({ accountNumber }: Account, note: string, proposalNumber: string) {
  if (!note) return
  const { name, email } = signedInUser()
  const earlier = newNotes.get(accountNumber) ?? []
  newNotes.set(accountNumber, [
    ...earlier,
    {
      id: `new-${earlier.length}`,
      type: 'Proposal',
      proposalNumber,
      note,
      createdBy: name ?? email,
      modifiedOn: new Date().toISOString(),
    },
  ])
}

function changeAccounts(accountNumbers: string[], change: Partial<Account>) {
  for (const n of accountNumbers) accountChanges.set(n, { ...accountChanges.get(n), ...change })
  return new HttpResponse(null, { status: 204 })
}

/** Puts the sample data back as it was, so tests don't affect each other. */
export function resetSampleChanges() {
  accountChanges.clear()
  newActivity.clear()
  newAccounts = []
  resetProposals()
  newNotes.clear()
  newSites = []
  newUsers = []
  userChanges.clear()
  userExtras.clear()
  savedDetails.clear()
  siteChanges.clear()
}

/** A request about one of an account's sites. The account's activity shows it until the page reloads. */
const siteRequest = (path: string, activity: string) =>
  http.post(`/api/accounts/:accountNumber/${path}`, async ({ params, request }) => {
    const accountNumber = String(params.accountNumber)
    const { siteNumber } = (await request.json()) as { siteNumber: string }
    const account = findAccount(accountNumber)
    if (!account || !sitesOf(accountNumber).some((s) => s.siteNumber === siteNumber))
      return new HttpResponse(null, { status: 404 })
    addActivity(account, `${activity} for site ${siteNumber}`)
    return new HttpResponse(null, { status: 204 })
  })

/** The account's rep is whoever is signed in. */
function makeAccount(added: NewAccount): Account {
  const { name, email, phones, source, company, title, referredBy } = added
  const now = new Date().toISOString()
  return {
    accountNumber: `C${Math.max(...allAccounts().map((a) => Number(a.accountNumber.slice(1)))) + 1}`,
    name,
    email,
    phone: phones.find((p) => p.primary)?.number ?? '',
    accountRep: signedInUser().name ?? signedInUser().email,
    source,
    siteCount: 0,
    company,
    title,
    proposalCount: 0,
    orderCount: 0,
    role: 'Dealer Manager',
    referralName: referredBy,
    createdOn: now,
    lastModified: now,
    status: 'Active',
  }
}

/** An account added since the page loaded. It only has what was added to it. */
function newDetail(accountNumber: unknown): AccountDetail | undefined {
  const account = newAccounts.find((a) => a.accountNumber === accountNumber)
  const none = { proposals: [], orders: [], files: [], notes: [], activity: [], contacts: [], referrals: [] }
  return account && { account, sites: [], ...none }
}

/** Site numbers follow the account's: C1000130's third site is 130-0030-03. */
function makeSite(account: Account, added: NewSite): Site {
  const n = Number(account.accountNumber.slice(-3)) - 100
  const { accountNumber, name, accountRep } = account
  const next = sitesOf(accountNumber).length + 1
  return {
    ...siteFromDetails(detailsFromNewSite(added)),
    siteNumber: `${100 + n}-${String(n).padStart(4, '0')}-${String(next).padStart(2, '0')}`,
    accountNumber,
    name,
    accountRep,
    siteStatus: 'New Lead',
    type: added.type,
    companyName: added.companyName || undefined,
  }
}

/** Endpoints for the Dealer view (see src/api/<section>.ts). Changes last until the page reloads. */
export const dealerHandlers = [
  http.get('/api/dashboard', () =>
    HttpResponse.json({ ...dashboard, rows: dashboardRows(currentProposals()) }),
  ),
  http.get('/api/accounts', () => HttpResponse.json(allAccounts().map(current))),
  http.post('/api/accounts', async ({ request }) => {
    const account = makeAccount((await request.json()) as NewAccount)
    newAccounts = [...newAccounts, account]
    addActivity(account, 'Account created')
    return HttpResponse.json(account, { status: 201 })
  }),
  http.post('/api/accounts/status', async ({ request }) => {
    const { accountNumbers, status } = (await request.json()) as AccountStatusChange
    return changeAccounts(accountNumbers, { status })
  }),
  http.post('/api/accounts/transfer', async ({ request }) => {
    const { accountNumbers, userId } = (await request.json()) as AccountTransfer
    const user = allUsers().find((u) => u.id === userId)
    if (!user) return new HttpResponse(null, { status: 404 })
    return changeAccounts(accountNumbers, { accountRep: user.name, role: user.role })
  }),
  http.get('/api/accounts/:accountNumber', ({ params }) => {
    const detail = accountDetail(String(params.accountNumber)) ?? newDetail(params.accountNumber)
    return detail
      ? HttpResponse.json({
          ...detail,
          account: current(detail.account),
          sites: sitesOf(detail.account.accountNumber),
          proposals: proposalsOf(detail.account.accountNumber),
          orders: ordersOf(detail.account.accountNumber),
          notes: [...detail.notes, ...(newNotes.get(detail.account.accountNumber) ?? [])],
          activity: [...detail.activity, ...(newActivity.get(detail.account.accountNumber) ?? [])],
        })
      : new HttpResponse(null, { status: 404 })
  }),
  siteRequest('design-requests', 'Design request sent'),
  siteRequest('survey-requests', 'Site survey request sent'),
  http.post('/api/accounts/:accountNumber/sites', async ({ params, request }) => {
    const account = findAccount(params.accountNumber)
    if (!account) return new HttpResponse(null, { status: 404 })
    const added = (await request.json()) as NewSite
    const site = makeSite(current(account), added)
    savedDetails.set(site.siteNumber, detailsFromNewSite(added))
    newSites = [...newSites, site]
    addActivity(account, `Site ${site.siteNumber} added`)
    return HttpResponse.json(site, { status: 201 })
  }),
  http.get('/api/accounts/:accountNumber/sites/:siteNumber/details', ({ params }) => {
    const site = sitesOf(String(params.accountNumber)).find((s) => s.siteNumber === params.siteNumber)
    return site ? HttpResponse.json(detailsOf(site)) : new HttpResponse(null, { status: 404 })
  }),
  http.put('/api/accounts/:accountNumber/sites/:siteNumber/details', async ({ params, request }) => {
    const account = findAccount(params.accountNumber)
    const site = sitesOf(String(params.accountNumber)).find((s) => s.siteNumber === params.siteNumber)
    if (!account || !site) return new HttpResponse(null, { status: 404 })
    const details = (await request.json()) as ProjectDetails
    savedDetails.set(site.siteNumber, details)
    siteChanges.set(site.siteNumber, siteFromDetails(details))
    addActivity(account, `Project details updated for site ${site.siteNumber}`)
    return new HttpResponse(null, { status: 204 })
  }),
  http.get('/api/sites', () => HttpResponse.json(allSites())),
  http.get('/api/area-choices', ({ request }) => {
    const area = new URL(request.url).searchParams
    return HttpResponse.json(areaChoices(area.get('state') ?? '', area.get('city') ?? ''))
  }),
  http.get('/api/utilities', ({ request }) => {
    const area = new URL(request.url).searchParams
    return HttpResponse.json(utilitiesFor(area.get('state') ?? '', area.get('zip') ?? ''))
  }),
  http.get('/api/sales', () => HttpResponse.json(sales)),
  http.get('/api/reports/sales', () => HttpResponse.json(salesReport)),
  http.get('/api/resources', () => HttpResponse.json(resources)),
  http.get('/api/software-updates', () => HttpResponse.json(softwareUpdates)),
  http.get('/api/users', () => HttpResponse.json(allUsers())),
  http.post('/api/users', async ({ request }) => {
    const { name, email, phone, roleId, newRole, defaults } = (await request.json()) as NewUser
    const role = newRole ? addRole(newRole) : allRoles().find((r) => r.id === roleId)
    if (!role) return new HttpResponse(null, { status: 404 })
    const added: PortalUser = {
      id: `U${allUsers().length + 1}`,
      name,
      email,
      phone,
      role: role.name,
      modified: new Date().toISOString(),
      status: 'Active',
    }
    newUsers = [...newUsers, added]
    userExtras.set(added.id, { defaults })
    return HttpResponse.json(added, { status: 201 })
  }),
  http.get('/api/users/:id', ({ params }) => {
    const user = allUsers().find((u) => u.id === params.id)
    if (!user) return new HttpResponse(null, { status: 404 })
    return HttpResponse.json({
      user,
      role: roleOf(user),
      defaults: savedSystemSettings().newUser,
      deactivateNotes: '',
      ...userExtras.get(user.id),
    } satisfies UserDetail)
  }),
  http.put('/api/users/:id', async ({ params, request }) => {
    const user = allUsers().find((u) => u.id === params.id)
    const { name, phone, roleId, newRole, defaults, deactivateNotes } = (await request.json()) as UserUpdate
    const role = newRole
      ? addRole(newRole)
      : [...allRoles(), ...(user ? [roleOf(user)] : [])].find((r) => r.id === roleId)
    if (!user || !role) return new HttpResponse(null, { status: 404 })
    // Their accounts show their name and role.
    changeAccounts(
      allAccounts()
        .map(current)
        .filter((a) => a.accountRep === user.name)
        .map((a) => a.accountNumber),
      { accountRep: name, role: role.name },
    )
    changeUser(user.id, { name, phone, role: role.name })
    userExtras.set(user.id, { defaults, deactivateNotes })
    return new HttpResponse(null, { status: 204 })
  }),
  http.post('/api/users/:id/status', async ({ params, request }) => {
    const id = String(params.id)
    const { status, notes = '' } = (await request.json()) as UserStatusChange
    if (!allUsers().some((u) => u.id === id)) return new HttpResponse(null, { status: 404 })
    changeUser(id, { status })
    if (status === 'Inactive') userExtras.set(id, { ...userExtras.get(id), deactivateNotes: notes })
    return new HttpResponse(null, { status: 204 })
  }),
]
