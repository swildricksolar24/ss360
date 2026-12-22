import type {
  DealerInfo,
  PlanChoice,
  PortalRole,
  RolePermissions,
  ProposalBranding,
  ProposalDefaults,
  SystemChoices,
  SystemSettings,
} from '../../api/types'
import { color } from '../../theme'

/** Made-up dealer settings. The EIN and bank numbers are plainly fake and belong to nobody. */
export const dealerInfo: DealerInfo = {
  photo: null,
  name: 'Dana Dealer',
  email: 'dana.dealer@example.com',
  phone: '(480) 555-0142',
  position: 'Owner',
  drm: 'Sam Whitaker',
  ownEmail: null,
  signature: 'Dana Dealer\nSample Solar Co.',
  companyName: 'Sample Solar Co.',
  dba: '',
  displayName: 'companyName',
  ein: '00-0000000',
  nameInProposal: 'Sample Solar Co.',
  address: { address: '100 Example Ave', unit: 'Suite 5', city: 'Mesa', state: 'Arizona', zip: '85201' },
  billingAddress: null,
  bankName: 'Example Bank',
  accountNumber: '000000000',
  routingNumber: '000000000',
  showInProposal: {
    residential: ['costBreakdown', 'manufacturerDetails', 'payment', 'proposalName'],
    commercial: ['cashFlow', 'costBreakdown', 'payment', 'pricePerWatt', 'proposalName'],
  },
}

const panels = {
  Hyundai: ['Hyundai 410 W (sample)', 'Hyundai 435 W (sample)'],
  Panasonic: ['Panasonic 400 W (sample)', 'Panasonic 420 W (sample)'],
  REC: ['REC 405 W (sample)', 'REC 430 W (sample)'],
}
const inverters = {
  Enphase: ['Enphase microinverter (sample)'],
  Tesla: ['Tesla 7.6 kW (sample)', 'Tesla 11.4 kW (sample)'],
}
const lenders = ['Credit Human', 'Dividend Finance', 'EnFin', 'LightReach', 'Solar Topps', 'Sungage']

export const systemChoices: SystemChoices = {
  panels,
  inverters,
  assemblies: Object.keys(panels).flatMap((panelMaker) =>
    Object.keys(inverters).map((inverterMaker) => ({
      name: `${panelMaker} + ${inverterMaker} + Racking (sample)`,
      panelMaker,
      inverterMaker,
    })),
  ),
  plans: Object.fromEntries(
    lenders.map((company) => [
      company,
      // Solar Topps doesn't lend: its plans are for buying outright.
      company === 'Solar Topps'
        ? ['Purchase (sample)', 'Purchase, discounted (sample)']
        : [`${company} 10-year (sample)`, `${company} 20-year (sample)`, `${company} 25-year (sample)`],
    ]),
  ),
}

const plan = (company: string, term = 0): PlanChoice => ({
  company,
  name: systemChoices.plans[company][term],
})

const defaults: ProposalDefaults = {
  useForNew: true,
  markupType: 'percent',
  systemMarkup: 10,
  batteryMarkup: 10,
  addersMarkup: 10,
  mainServiceMarkup: 10,
  hideCosts: false,
  panelMaker: 'Hyundai',
  panelModel: panels.Hyundai[0],
  inverterMaker: 'Tesla',
  inverterModel: inverters.Tesla[0],
  assembly: 'Hyundai + Tesla + Racking (sample)',
  solarPlans: [plan('Credit Human'), plan('Dividend Finance', 1), plan('Sungage', 1), plan('Solar Topps')],
  addOnPlans: [plan('Credit Human'), plan('EnFin'), plan('Sungage'), plan('Solar Topps')],
}

export const standardSystemSettings: SystemSettings = {
  own: { residential: defaults, commercial: defaults },
  newUser: { residential: defaults, commercial: defaults },
}

export const systemSettings: SystemSettings = {
  own: {
    residential: { ...defaults, systemMarkup: 12.5, batteryMarkup: 8 },
    commercial: { ...defaults, markupType: 'costPerWatt', systemMarkup: 0.35 },
  },
  newUser: {
    residential: {
      ...defaults,
      panelMaker: 'Panasonic',
      panelModel: panels.Panasonic[0],
      assembly: 'Panasonic + Tesla + Racking (sample)',
    },
    commercial: defaults,
  },
}

const standardPicture = { saved: ['default'], picked: 'default' }

export const standardBranding: ProposalBranding = {
  logo: null,
  primaryColor: { saved: [color.brand.green], picked: color.brand.green },
  secondaryColor: { saved: [color.brand.orange], picked: color.brand.orange },
  template: { residential: '1', commercial: '1' },
  background: {
    residential: { solar: standardPicture, addOn: standardPicture },
    commercial: { solar: standardPicture, addOn: standardPicture },
  },
}

export const proposalBranding: ProposalBranding = {
  ...standardBranding,
  template: { residential: '3', commercial: '1' },
}

/** What the sample roles can do. Features not listed can't be opened. */
const consultant: RolePermissions = {
  dashboard: ['read'],
  'accounts.list': ['read', 'write'],
  'accounts.chats': ['read', 'write'],
  'accounts.proposals': ['read', 'write'],
  'accounts.orders': ['read'],
  'accounts.files': ['read', 'write'],
  'accounts.notes': ['read', 'write'],
  'accounts.activity': ['read'],
  'accounts.contacts': ['read', 'write'],
  sites: ['read', 'write'],
  proposals: ['read', 'write'],
  orders: ['read'],
  resources: ['read'],
}
const coordinator: RolePermissions = {
  dashboard: ['read'],
  'accounts.list': ['read'],
  'accounts.orders': ['read', 'write'],
  'accounts.files': ['read', 'write'],
  sites: ['read'],
  orders: ['read', 'write', 'delete'],
  reports: ['read'],
}
const canvasser: RolePermissions = { dashboard: ['read'], 'accounts.list': ['read'] }
const manager: RolePermissions = {
  ...consultant,
  ...coordinator,
  'accounts.list': ['read', 'write', 'delete'],
  sales: ['read'],
  'settings.role': ['read'],
}

export const roles: PortalRole[] = [
  {
    id: 'ROLE1',
    name: 'Energy Consultant',
    permissions: consultant,
    modified: '2026-11-18T16:00:00.000Z',
    status: 'Active',
  },
  {
    id: 'ROLE2',
    name: 'Dealer Manager',
    permissions: manager,
    modified: '2026-10-02T16:00:00.000Z',
    status: 'Active',
  },
  {
    id: 'ROLE3',
    name: 'Order Coordinator',
    permissions: coordinator,
    modified: '2026-08-21T16:00:00.000Z',
    status: 'Active',
  },
  {
    id: 'ROLE4',
    name: 'Summer Canvasser',
    permissions: canvasser,
    modified: '2026-05-06T16:00:00.000Z',
    status: 'Inactive',
  },
]
