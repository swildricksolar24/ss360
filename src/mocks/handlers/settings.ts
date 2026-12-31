import { http, HttpResponse } from 'msw'
import type { DealerInfo, NewRole, PortalRole, ProposalBranding, SystemSettings } from '../../api/types'
import {
  dealerInfo,
  proposalBranding,
  roles,
  standardBranding,
  standardSystemSettings,
  systemChoices,
  systemSettings,
} from '../data/settings'

const sample = () => ({ dealer: dealerInfo, system: systemSettings, proposals: proposalBranding })
/** What has been saved since the page loaded. The sample data itself is never edited. */
let saved = sample()
let newRoles: PortalRole[] = []

export const savedSystemSettings = () => saved.system
export const savedDealerInfo = () => saved.dealer
export const savedBranding = () => saved.proposals

export const allRoles = () => [...roles, ...newRoles]

/** Also called when Add User makes a new role. */
export function addRole({ name, permissions }: NewRole): PortalRole {
  const added: PortalRole = {
    id: `ROLE${allRoles().length + 1}`,
    name,
    permissions,
    modified: new Date().toISOString(),
    status: 'Active',
  }
  newRoles = [...newRoles, added]
  return added
}

/** Puts the sample settings back as they were, so tests don't affect each other. */
export function resetSampleSettings() {
  saved = sample()
  newRoles = []
}

const done = () => new HttpResponse(null, { status: 204 })

/** The Settings page's tabs (see src/api/settings.ts). Changes last until the page reloads. */
export const settingsHandlers = [
  http.get('/api/settings/dealer', () => HttpResponse.json(saved.dealer)),
  http.put('/api/settings/dealer', async ({ request }) => {
    saved = { ...saved, dealer: (await request.json()) as DealerInfo }
    return done()
  }),
  http.get('/api/settings/system', () =>
    HttpResponse.json({ saved: saved.system, standard: standardSystemSettings, choices: systemChoices }),
  ),
  http.put('/api/settings/system', async ({ request }) => {
    saved = { ...saved, system: (await request.json()) as SystemSettings }
    return done()
  }),
  http.get('/api/settings/proposals', () =>
    HttpResponse.json({ saved: saved.proposals, standard: standardBranding }),
  ),
  http.put('/api/settings/proposals', async ({ request }) => {
    saved = { ...saved, proposals: (await request.json()) as ProposalBranding }
    return done()
  }),
  http.get('/api/settings/roles', () => HttpResponse.json(allRoles())),
  http.post('/api/settings/roles', async ({ request }) =>
    HttpResponse.json(addRole((await request.json()) as NewRole), { status: 201 }),
  ),
]
