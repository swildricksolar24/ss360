import { http, HttpResponse } from 'msw'
import type { AccountEdit, AccountStatusChange, AccountTransfer } from '../../api/accounts'
import type {
  Account,
  AccountDetail,
  AccountRepInfo,
  Dealer,
  DealerDetail,
  NewAccount,
  NewContact,
  NewDesignRequest,
  NewFiles,
  NewNote,
  NewPerson,
  NewReferral,
  NewSite,
  NewUser,
  PortalRole,
  PortalUser,
  ProjectDetails,
  Site,
  UserDetail,
  UserUpdate,
} from '../../api/types'
import type { SiteStatusChange } from '../../api/sites'
import type { UserStatusChange } from '../../api/users'
import { siteInText } from '../../features/accounts/accountSites'
import { signedInUser } from '../../features/auth/signedInUser'
import { accountDetail, dashboardFor, resources } from '../data/dealer'
import {
  dealershipOf,
  dealershipOfUser,
  dealerships,
  firstAccount,
  isMine,
  isMyDealership,
} from '../data/dealerships'
import { addDesignRequest, designRequestsOf, resetDesignRequests } from '../data/designRequests'
import { deleteSite, isKept, resetDeletedSites } from '../data/deletedSites'
import { every } from '../data/everyDealer'
import { areaChoices, detailsFromNewSite, detailsFromSite, siteFromDetails } from '../data/projectDetails'
import { currentOrders, currentProposals, findOrder, resetProposals } from '../data/proposalStore'
import { companyInfo } from '../data/companyInfo'
import { softwareUpdates } from '../data/softwareUpdates'
import { utilitiesFor } from '../data/utilities'
import { newRolePermissions } from '../../features/users/permissions'
import { addRole, allRoles, savedSystemSettings } from './settings'

/** What has been changed since the page loaded. The sample data itself is never edited. */
const accountChanges = new Map<string, Partial<Account>>()
let newAccounts: Account[] = []
/** By account number: what was added to its tabs. */
type Additions = Pick<AccountDetail, 'files' | 'notes' | 'activity' | 'contacts' | 'referrals'>
const additions = new Map<string, Additions>()
/** By account, tab and id: a record changed on its side panel, or null once deleted. */
const recordChanges = new Map<string, Record<string, unknown> | null>()
const recordKey = (accountNumber: string, tab: string, id: string) => `${accountNumber}/${tab}/${id}`
/** A tab's records as they are now: changes made, deleted ones left out. */
function asChanged<T extends { id: string }>(accountNumber: string, tab: keyof Additions, records: T[]) {
  return records.flatMap((r) => {
    const key = recordKey(accountNumber, tab, r.id)
    if (!recordChanges.has(key)) return [r]
    const change = recordChanges.get(key)
    return change ? [{ ...r, ...change }] : []
  })
}
/** Only whoever wrote a note can change or delete it. */
function notTheirNote(accountNumber: string, tab: string, id: string) {
  if (tab !== 'notes') return false
  const notes = [...(accountDetail(accountNumber)?.notes ?? []), ...additionsTo(accountNumber).notes]
  return notes.find((n) => n.id === id)?.createdBy !== author()
}
/** The tabs whose records can be changed or deleted, and what can be changed on each. */
const editable: Partial<Record<keyof Additions, string[]>> = {
  files: ['name'],
  notes: ['note', 'pinned', 'popup'],
  contacts: ['name', 'email', 'phone', 'title'],
  referrals: ['name', 'phone', 'email', 'relation', 'type'],
}
const recordName: Record<keyof Additions, string> = {
  files: 'File',
  notes: 'Note',
  activity: 'Activity',
  contacts: 'Contact',
  referrals: 'Referral',
}
let newSites: Site[] = []
let newUsers: PortalUser[] = []
const userChanges = new Map<string, Partial<PortalUser>>()
/** By user id: the parts of Edit User that aren't in the list of users. */
const userExtras = new Map<string, Partial<Pick<UserDetail, 'defaults' | 'deactivateNotes'>>>()
/** By site number: details from Add Site, or saved on Project Details. */
const savedDetails = new Map<string, ProjectDetails>()
const siteChanges = new Map<string, Partial<Site>>()

/** Those the person signed in may see, as is everything else here. */
const allAccounts = () => [...every.accounts, ...newAccounts].filter((a) => isMine(a.accountNumber))
export const findAccount = (accountNumber: unknown) =>
  allAccounts().find((a) => a.accountNumber === accountNumber)
/** A dealership's team. The office gets everyone's and a DRM their dealers', to look up a rep. */
const allUsers = () => {
  return [...every.users, ...newUsers]
    .filter((u) => isMyDealership(dealershipOfUser(u.id)))
    .map((u) => ({ ...u, ...userChanges.get(u.id) }))
}

/** Those who run a dealership. The office's list has only them; a DRM's has their teams as well. */
const isDealer = ({ role }: PortalUser) => role === 'Dealer' || role === 'Dealer Manager'
const dealerOf = (user: PortalUser): Dealer => {
  const { id, company } = dealershipOfUser(user.id)
  return { ...user, dealerId: id, company }
}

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
const allSites = () =>
  [...every.sites, ...newSites]
    .filter((s) => isMine(s.accountNumber) && isKept(s))
    .map((s) => ({ ...s, ...siteChanges.get(s.siteNumber) }))
const siteOfProposal = ({ proposalNumber }: { proposalNumber: string }) =>
  allSites().find((s) => proposalNumber.startsWith(s.siteNumber))
const mine = <T extends { accountNumber: string; proposalNumber: string }>(all: T[]) =>
  all.filter((r) => isMine(r.accountNumber) && isKept(r))
const sitesOf = (accountNumber: string) => allSites().filter((s) => s.accountNumber === accountNumber)

export const findSite = (siteNumber: string) => allSites().find((s) => s.siteNumber === siteNumber)
/** Those sites with their accounts, or nothing if one isn't there. */
function chosenSites(siteNumbers: string[]) {
  const found = siteNumbers.flatMap((number) => {
    const site = findSite(number)
    const account = site && findAccount(site.accountNumber)
    return account ? [{ site, account }] : []
  })
  return found.length === siteNumbers.length ? found : undefined
}
/** A site's details. Nobody picked to sign: the account holder signs both, as on live. */
export function detailsOf(site: Site): ProjectDetails {
  const details = savedDetails.get(site.siteNumber) ?? detailsFromSite(site)
  const holder = every.accounts.concat(newAccounts).find((a) => a.accountNumber === site.accountNumber)?.email
  const signer = (a: ProjectDetails['utilityPacket']) =>
    a.signeeEmails.length || !holder ? a : { ...a, signeeEmails: [holder] }
  return {
    ...details,
    installationAgreement: signer(details.installationAgreement),
    utilityPacket: signer(details.utilityPacket),
  }
}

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

const additionsTo = (accountNumber: string): Additions =>
  additions.get(accountNumber) ?? { files: [], notes: [], activity: [], contacts: [], referrals: [] }

/** Adds a record to one of an account's tabs, with an id of its own. */
function add<K extends keyof Additions>(
  accountNumber: string,
  tab: K,
  record: Omit<Additions[K][number], 'id'>,
) {
  const earlier = additionsTo(accountNumber)
  const added = { ...record, id: `new-${earlier[tab].length}` } as Additions[K][number]
  additions.set(accountNumber, { ...earlier, [tab]: [...earlier[tab], added] })
  return added
}

/** A line in the account's activity log, on the site it names, if it names one. */
export function addActivity(account: Account, activity: string, siteNumber = siteInText(activity)) {
  add(account.accountNumber, 'activity', {
    siteNumber,
    activity,
    modifiedBy: signedInUser().role === 'Dealer' ? current(account).accountRep : author(),
    modifiedOn: new Date().toISOString(),
  })
}

/** Who is signed in, for the "Created by" column. */
export const author = () => signedInUser().name ?? signedInUser().email

/** The account's files, with those added, renamed or deleted since the page loaded. */
export const filesOf = (accountNumber: string) =>
  asChanged(
    accountNumber,
    'files',
    [...(accountDetail(accountNumber, every)?.files ?? []), ...additionsTo(accountNumber).files].filter(
      isKept,
    ),
  )

export const addFiles = (accountNumber: string, { files, siteNumber = null }: NewFiles) =>
  files.map(({ name, utility }) =>
    add(accountNumber, 'files', {
      siteNumber,
      name,
      date: new Date().toISOString(),
      type: utility ? 'Utility' : 'Other',
      addedBy: author(),
    }),
  )

function changeAccounts(accountNumbers: string[], change: Partial<Account>) {
  for (const n of accountNumbers) accountChanges.set(n, { ...accountChanges.get(n), ...change })
  return new HttpResponse(null, { status: 204 })
}

/** Puts the sample data back as it was, so tests don't affect each other. */
export function resetSampleChanges() {
  accountChanges.clear()
  additions.clear()
  recordChanges.clear()
  newAccounts = []
  resetProposals()
  resetDesignRequests()
  newSites = []
  newUsers = []
  userChanges.clear()
  userExtras.clear()
  savedDetails.clear()
  siteChanges.clear()
  resetDeletedSites()
}

/** A request about one of an account's sites. The account's activity shows it until the page reloads. */
const siteRequest = <T extends { siteNumber: string }>(
  path: string,
  activity: string,
  keep?: (site: Site, sent: T) => void,
) =>
  http.post(`/api/accounts/:accountNumber/${path}`, async ({ params, request }) => {
    const accountNumber = String(params.accountNumber)
    const sent = (await request.json()) as T
    const account = findAccount(accountNumber)
    const site = sitesOf(accountNumber).find((s) => s.siteNumber === sent.siteNumber)
    if (!account || !site) return new HttpResponse(null, { status: 404 })
    keep?.(site, sent)
    addActivity(account, `${activity} for site ${site.siteNumber}`)
    return new HttpResponse(null, { status: 204 })
  })

/** Something added on one of an account's tabs. `save` keeps it and says what to log. */
const addition = <T>(path: string, save: (accountNumber: string, added: T, now: string) => string) =>
  http.post(`/api/accounts/:accountNumber/${path}`, async ({ params, request }) => {
    const account = findAccount(params.accountNumber)
    if (!account) return new HttpResponse(null, { status: 404 })
    const added = (await request.json()) as T & { siteNumber?: string | null }
    const said = save(account.accountNumber, added, new Date().toISOString())
    addActivity(account, said, added.siteNumber ?? siteInText(said))
    return new HttpResponse(null, { status: 204 })
  })

/** What the Contacts and Referrals tables show about someone. */
const listed = ({ name, email, phones, title }: NewPerson, modified: string) => ({
  name,
  email,
  phone: phones.find((p) => p.primary)?.number ?? '',
  title,
  modified,
})

/** Someone added from Referred By goes under the account's Referrals. */
function addReferrer({ accountNumber }: Account, { newReferrer }: NewAccount) {
  if (!newReferrer) return
  const now = new Date().toISOString()
  add(accountNumber, 'referrals', { ...listed(newReferrer, now), relation: null, type: null })
}

/** The next number in the signed-in person's dealership. What the office adds goes to the first one. */
function nextAccountNumber() {
  const own = signedInUser().dealerId ?? dealerships[0].id
  const start = firstAccount + 100 * dealerships.findIndex((d) => d.id === own)
  const used = [...every.accounts, ...newAccounts]
    .filter((a) => dealershipOf(a.accountNumber).id === own)
    .map((a) => Number(a.accountNumber.slice(1)))
  return `C${Math.max(start - 1, ...used) + 1}`
}

/** What Add Account and Edit Account both keep about the customer. */
const customerFields = (sent: NewAccount) => ({
  name: sent.name,
  email: sent.email,
  cc: sent.cc,
  bcc: sent.bcc,
  phones: sent.phones,
  phone: sent.phones.find((p) => p.primary)?.number ?? '',
  source: sent.source,
  company: sent.company,
  title: sent.title,
  referralName: sent.referredBy,
  customerRole: sent.role,
})

/** The account's rep is whoever is signed in. */
function makeAccount(added: NewAccount): Account {
  const now = new Date().toISOString()
  return {
    accountNumber: nextAccountNumber(),
    ...customerFields(added),
    accountRep: added.accountRep || author(),
    siteCount: 0,
    proposalCount: 0,
    orderCount: 0,
    role: 'Dealer Manager',
    createdOn: now,
    lastModified: now,
    status: 'Active',
  }
}

/** An account added since the page loaded. It only has what was added to it. */
function newDetail(accountNumber: unknown): AccountDetail | undefined {
  const account = newAccounts.find((a) => a.accountNumber === accountNumber)
  const none = {
    proposals: [],
    designRequests: [],
    orders: [],
    files: [],
    notes: [],
    activity: [],
    contacts: [],
    referrals: [],
  }
  return account && { account, sites: [], ...none }
}

/** Site numbers follow the account's: C1000130's third site is 130-0030-03. */
function makeSite(account: Account, added: NewSite): Site {
  const n = Number(account.accountNumber.slice(-3)) - 100
  const { accountNumber, name, accountRep } = account
  // Counts deleted ones too, so their numbers aren't used again.
  const next = [...every.sites, ...newSites].filter((s) => s.accountNumber === accountNumber).length + 1
  return {
    ...siteFromDetails(detailsFromNewSite(added)),
    siteNumber: `${100 + n}-${String(n).padStart(4, '0')}-${String(next).padStart(2, '0')}`,
    accountNumber,
    name,
    accountRep,
    siteStatus: 'New Lead',
    type: added.type,
  }
}

/** Endpoints for the Dealer view (see src/api/<section>.ts). Changes last until the page reloads. */
export const dealerHandlers = [
  http.get('/api/dashboard', () =>
    HttpResponse.json(dashboardFor(mine(every.commissions), currentProposals(), currentOrders())),
  ),
  http.get('/api/accounts', () => HttpResponse.json(allAccounts().map(current))),
  http.post('/api/accounts', async ({ request }) => {
    if (signedInUser().role === 'DRM') return new HttpResponse(null, { status: 403 })
    const sent = (await request.json()) as NewAccount
    const account = makeAccount(sent)
    newAccounts = [...newAccounts, account]
    addActivity(account, 'Account created')
    addReferrer(account, sent)
    return HttpResponse.json(account, { status: 201 })
  }),
  http.post('/api/accounts/status', async ({ request }) => {
    if (signedInUser().role === 'DRM') return new HttpResponse(null, { status: 403 })
    const { accountNumbers, status } = (await request.json()) as AccountStatusChange
    return changeAccounts(accountNumbers, { status })
  }),
  http.get('/api/accounts/:accountNumber/rep', ({ params }) => {
    const account = findAccount(params.accountNumber)
    if (!account) return new HttpResponse(null, { status: 404 })
    const dealership = dealershipOf(account.accountNumber)
    const team = allUsers().filter((u) => dealershipOfUser(u.id).id === dealership.id)
    const owner = team.find((u) => u.role === 'Dealer') ?? team.find(isDealer) ?? team[0]
    const rep = team.find((u) => u.name === current(account).accountRep)
    const contact = ({ name, role, phone, email }: PortalUser) => ({ name, role, phone, email })
    return HttpResponse.json({
      // The dealer looking after the account themselves has just the one card.
      rep:
        rep?.id === owner?.id
          ? null
          : rep
            ? contact(rep)
            : // A rep who isn't on the team any more: just their name.
              { name: current(account).accountRep, role: current(account).role, phone: '', email: '' },
      dealer: { ...contact(owner), company: dealership.company },
    } satisfies AccountRepInfo)
  }),
  http.post('/api/accounts/:accountNumber/edit', async ({ params, request }) => {
    const account = findAccount(params.accountNumber)
    if (!account || signedInUser().role === 'DRM') return new HttpResponse(null, { status: 404 })
    const sent = (await request.json()) as AccountEdit
    addActivity(account, 'Account details changed')
    addReferrer(account, sent)
    return changeAccounts([account.accountNumber], {
      ...customerFields(sent),
      // A new rep brings their role, as a transfer does.
      ...(sent.accountRep
        ? {
            accountRep: sent.accountRep,
            role: allUsers().find((u) => u.name === sent.accountRep)?.role ?? current(account).role,
          }
        : {}),
      lastModified: new Date().toISOString(),
    })
  }),
  http.post('/api/accounts/transfer', async ({ request }) => {
    const { accountNumbers, userId } = (await request.json()) as AccountTransfer
    const user = allUsers().find((u) => u.id === userId)
    if (!user) return new HttpResponse(null, { status: 404 })
    return changeAccounts(accountNumbers, { accountRep: user.name, role: user.role })
  }),
  http.get('/api/accounts/:accountNumber', ({ params }) => {
    const accountNumber = String(params.accountNumber)
    if (!isMine(accountNumber)) return new HttpResponse(null, { status: 404 })
    const detail = accountDetail(accountNumber, every) ?? newDetail(accountNumber)
    const more = additionsTo(String(params.accountNumber))
    return detail
      ? HttpResponse.json({
          ...detail,
          account: current(detail.account),
          sites: sitesOf(detail.account.accountNumber),
          proposals: proposalsOf(detail.account.accountNumber),
          designRequests: designRequestsOf(sitesOf(detail.account.accountNumber)),
          orders: ordersOf(detail.account.accountNumber),
          files: filesOf(accountNumber),
          notes: asChanged(accountNumber, 'notes', [...detail.notes, ...more.notes].filter(isKept)),
          activity: [...detail.activity, ...more.activity],
          contacts: asChanged(accountNumber, 'contacts', [...detail.contacts, ...more.contacts]),
          referrals: asChanged(accountNumber, 'referrals', [...detail.referrals, ...more.referrals]),
        })
      : new HttpResponse(null, { status: 404 })
  }),
  siteRequest<NewDesignRequest>('design-requests', 'Design request sent', (site, form) =>
    addDesignRequest(site, form, author()),
  ),
  siteRequest('survey-requests', 'Site survey request sent'),
  siteRequest('survey-complete', 'Site survey marked complete'),
  http.post('/api/accounts/:accountNumber/files', async ({ params, request }) => {
    const account = findAccount(params.accountNumber)
    if (!account) return new HttpResponse(null, { status: 404 })
    const sent = (await request.json()) as NewFiles
    const { files, siteNumber } = sent
    const added = addFiles(account.accountNumber, sent)
    const said = files.length > 1 ? `${files.length} files added` : `File ${files[0].name} added`
    addActivity(account, said, siteNumber ?? siteInText(said))
    return HttpResponse.json(added, { status: 201 })
  }),
  addition<NewNote>(
    'notes',
    (accountNumber, { note, pinned, popup, notify, siteNumber = null, proposalNumber = null }, now) => {
      add(accountNumber, 'notes', {
        siteNumber,
        type: proposalNumber ? 'Proposal' : 'General',
        proposalNumber,
        note,
        pinned,
        popup,
        createdBy: author(),
        modifiedOn: now,
      })
      return notify.length ? `Note added, ${notify.join(', ')} notified` : 'Note added'
    },
  ),
  addition<NewContact>('contacts', (accountNumber, contact, now) => {
    add(accountNumber, 'contacts', listed(contact, now))
    return `Contact ${contact.name} added`
  }),
  addition<NewReferral>('referrals', (accountNumber, referral, now) => {
    add(accountNumber, 'referrals', { ...listed(referral, now), relation: referral.relation, type: null })
    return `Referral ${referral.name} added`
  }),
  // A file, note, contact or referral changed or deleted from its side panel.
  http.put('/api/accounts/:accountNumber/:tab/:id', async ({ params, request }) => {
    const account = findAccount(params.accountNumber)
    const tab = String(params.tab) as keyof Additions
    const fields = editable[tab]
    if (!account || !fields?.length) return new HttpResponse(null, { status: 404 })
    if (notTheirNote(account.accountNumber, tab, String(params.id)))
      return new HttpResponse(null, { status: 403 })
    const sent = (await request.json()) as Record<string, unknown>
    const change = Object.fromEntries(fields.filter((f) => f in sent).map((f) => [f, sent[f]]))
    const key = recordKey(account.accountNumber, tab, String(params.id))
    const now = new Date().toISOString()
    const stamp = tab === 'notes' ? { modifiedOn: now } : { modified: now }
    recordChanges.set(key, { ...recordChanges.get(key), ...change, ...stamp })
    addActivity(account, `${recordName[tab]} changed`)
    return new HttpResponse(null, { status: 204 })
  }),
  // Before the route for files, notes and the like, which would also match.
  // From the account page: never a site with an order or an accepted proposal (mark it Lost instead).
  http.delete('/api/accounts/:accountNumber/sites/:siteNumber', ({ params }) => {
    if (signedInUser().role === 'DRM') return new HttpResponse(null, { status: 403 })
    const account = findAccount(params.accountNumber)
    const site = sitesOf(String(params.accountNumber)).find((s) => s.siteNumber === params.siteNumber)
    if (!account || !site) return new HttpResponse(null, { status: 404 })
    const theirs = currentProposals().filter((p) => p.siteNumber === site.siteNumber)
    if (theirs.some((p) => p.orderStatus || p.status === 'Accepted'))
      return new HttpResponse(null, { status: 409 })
    deleteSite(site.siteNumber)
    addActivity(account, `Site ${site.siteNumber} deleted`, null)
    return new HttpResponse(null, { status: 204 })
  }),
  http.delete('/api/accounts/:accountNumber/:tab/:id', ({ params }) => {
    const account = findAccount(params.accountNumber)
    const tab = String(params.tab) as keyof Additions
    if (!account || !editable[tab]) return new HttpResponse(null, { status: 404 })
    if (notTheirNote(account.accountNumber, tab, String(params.id)))
      return new HttpResponse(null, { status: 403 })
    recordChanges.set(recordKey(account.accountNumber, tab, String(params.id)), null)
    addActivity(account, `${recordName[tab]} deleted`)
    return new HttpResponse(null, { status: 204 })
  }),
  http.post('/api/accounts/:accountNumber/sites', async ({ params, request }) => {
    if (signedInUser().role === 'DRM') return new HttpResponse(null, { status: 403 })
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
  http.post('/api/sites/status', async ({ request }) => {
    const { siteNumbers, status, notes } = (await request.json()) as SiteStatusChange
    const chosen = chosenSites(siteNumbers)
    if (!chosen) return new HttpResponse(null, { status: 404 })
    for (const { site, account } of chosen) {
      siteChanges.set(site.siteNumber, {
        ...siteChanges.get(site.siteNumber),
        siteStatus: status,
        lastModified: new Date().toISOString(),
      })
      addActivity(
        account,
        `Site ${site.siteNumber} status changed to ${status}${notes && `. Notes: ${notes}`}`,
      )
    }
    return new HttpResponse(null, { status: 204 })
  }),
  http.post('/api/sites/delete', async ({ request }) => {
    const { siteNumbers } = (await request.json()) as { siteNumbers: string[] }
    const chosen = chosenSites(siteNumbers)
    if (!chosen) return new HttpResponse(null, { status: 404 })
    // As on the account page: never a site with an order or an accepted proposal.
    const held = (siteNumber: string) =>
      currentProposals().some(
        (p) => p.siteNumber === siteNumber && (p.orderStatus || p.status === 'Accepted'),
      )
    if (chosen.some(({ site }) => held(site.siteNumber))) return new HttpResponse(null, { status: 409 })
    for (const { site, account } of chosen) {
      deleteSite(site.siteNumber)
      addActivity(account, `Site ${site.siteNumber} deleted`, null)
    }
    return new HttpResponse(null, { status: 204 })
  }),
  http.get('/api/area-choices', ({ request }) => {
    const area = new URL(request.url).searchParams
    return HttpResponse.json(areaChoices(area.get('state') ?? '', area.get('city') ?? ''))
  }),
  http.get('/api/utilities', ({ request }) => {
    const area = new URL(request.url).searchParams
    return HttpResponse.json(utilitiesFor(area.get('state') ?? '', area.get('zip') ?? ''))
  }),
  http.get('/api/sales', () =>
    HttpResponse.json({
      summary: mine(every.commissions).map((c) => {
        const order = findOrder(c.proposalNumber)
        return {
          ...c,
          siteCompanyName: siteOfProposal(c)?.companyName ?? null,
          submittedOn: order?.submittedOn ?? null,
          orderStatus: order?.orderStatus ?? null,
        }
      }),
      entries: mine(every.entries).map((e) => ({
        ...e,
        dealer: dealershipOf(e.accountNumber).company,
      })),
    }),
  ),
  http.get('/api/reports/sales', () =>
    HttpResponse.json({ projects: mine(every.projects), bonusTiers: every.bonusTiers }),
  ),
  http.get('/api/resources', () => HttpResponse.json(resources)),
  http.get('/api/software-updates', () => HttpResponse.json(softwareUpdates)),
  http.get('/api/users', () => HttpResponse.json(allUsers())),
  http.get('/api/dealers', () =>
    signedInUser().role === 'Dealer'
      ? new HttpResponse(null, { status: 403 })
      : HttpResponse.json(
          allUsers()
            .filter((u) => (signedInUser().role === 'DRM' ? u.email !== signedInUser().email : isDealer(u)))
            .map(dealerOf),
        ),
  ),
  http.get('/api/dealers/:id', ({ params }) => {
    const user = allUsers().find((u) => u.id === params.id)
    if (signedInUser().role === 'Dealer') return new HttpResponse(null, { status: 403 })
    return user && isDealer(user)
      ? HttpResponse.json({ dealer: dealerOf(user), company: companyInfo(user) } satisfies DealerDetail)
      : new HttpResponse(null, { status: 404 })
  }),
  http.post('/api/users', async ({ request }) => {
    const { name, email, phone, roleId, newRole, defaults } = (await request.json()) as NewUser
    const role = newRole ? addRole(newRole) : allRoles().find((r) => r.id === roleId)
    if (!role) return new HttpResponse(null, { status: 404 })
    const added: PortalUser = {
      id: `${signedInUser().dealerId === dealerships[0].id ? '' : `${signedInUser().dealerId}-`}U${allUsers().length + 1}`,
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
