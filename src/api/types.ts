/**
 * Shapes of portal records. Phase 2 fills these in from the live portal map (docs/portal-map.md).
 */

export type DesignRequestType = 'New Proposal' | 'Existing Proposal'
export type DesignRequestStatus = 'New' | 'In Progress' | 'Completed' | 'Canceled'

export interface DesignRequest {
  /** e.g. "017-0298-01-01" */
  requestNumber: string
  type: DesignRequestType
  /** Only set for Existing Proposal requests. */
  proposalNumber: string | null
  /** ISO 8601 timestamp. */
  requestedOn: string
  accountRep: string
  status: DesignRequestStatus
}

/* ---------- Dealer view (docs/portal-map.md). Dates are ISO 8601 strings. ---------- */

export type DocumentStatus = 'Not Sent' | 'Sent' | 'Signed'
export type AccountStatus = 'Active' | 'Inactive'
export type SiteType = 'Residential' | 'Commercial'
export type SiteStatus = 'New Lead' | 'Contacted' | 'Proposal Sent' | 'Sold' | 'Lost'
export type ProposalType = 'Solar' | 'Add On'
export type ProposalStatus = 'Created' | 'Sent' | 'Accepted' | 'Canceled'
export type DesignStatus = 'Draft' | 'Requested' | 'Completed' | 'Invalid'
export type OrderStatus = 'Pending Submission' | 'Submitted' | 'Requires Attention' | 'Approved'
export type CommissionStatus = 'Pending' | 'Partially Paid' | 'Paid'
export type AccountSource =
  'Canvassing' | 'Event' | 'Office' | 'Referral' | 'Self-generated' | 'SunPower' | 'Website'

export interface Account {
  /** e.g. "C1000101" */
  accountNumber: string
  name: string
  /** US format, e.g. "(602) 555-0101" */
  phone: string
  email: string
  accountRep: string
  source: AccountSource
  siteCount: number
  lastModified: string
  status: AccountStatus
}

export interface Site {
  /** e.g. "101-0001-01" */
  siteNumber: string
  accountNumber: string
  name: string
  address: string
  siteStatus: SiteStatus
  accountRep: string
  type: SiteType
  utility: string
  /** Annual usage, kWh. */
  usageKwh: number
  lastModified: string
}

export interface Proposal {
  /** e.g. "101-0001-01-01" */
  proposalNumber: string
  accountNumber: string
  siteNumber: string
  name: string
  proposalName: string
  accountRep: string
  type: ProposalType
  status: ProposalStatus
  designStatus: DesignStatus
  kwDc: number | null
  panel: string | null
  panelQty: number | null
  battery: string | null
  batteryQty: number | null
  agreement: DocumentStatus
  utilityPacket: DocumentStatus
  orderStatus: OrderStatus | null
  acceptedOn: string | null
  lastModified: string
}

export interface Order {
  proposalNumber: string
  accountNumber: string
  accountRep: string
  name: string
  type: ProposalType
  planName: string
  acceptedOn: string
  submittedOn: string | null
  agreement: DocumentStatus
  utilityPacket: DocumentStatus
  documentStatus: 'Incomplete' | 'Complete'
  engineeringStatus: 'Not Started' | 'In Progress' | 'Completed'
  orderStatus: OrderStatus
}

export interface Commission {
  /** e.g. "AG-20461" */
  agreementNumber: string
  accountRep: string
  name: string
  netCommission: number
  paid: number
  pending: number
  status: CommissionStatus
  approvedOn: string
}

export interface CommissionEntry {
  id: string
  agreementNumber: string
  name: string
  description: string
  amount: number
  postedOn: string
}

export interface SalesData {
  summary: Commission[]
  entries: CommissionEntry[]
}

export type DashboardFilter = 'documentsNotSent' | 'readyToSubmit' | 'requiresAttention' | 'manualAccept'

export interface DashboardRow {
  proposalNumber: string
  accountNumber: string
  accountRep: string
  accountName: string
  acceptedOn: string | null
  agreement: DocumentStatus
  utilityPacket: DocumentStatus
  /** Which stat cards this row is counted in. */
  filters: DashboardFilter[]
}

export interface DashboardData {
  commissionsLast30Days: number
  rows: DashboardRow[]
}

export interface SalesReportRow {
  projectDetails: string
  siteCompanyName: string | null
  energyConsultant: string
  approvedOn: string
  kw: number
  grossSale: number
  planType: string
  markup: number
  cos: number
  discount: number
  backCharge: number
  netCommission: number
  paid: number
  pending: number
}

export type ResourceTab = 'Library' | 'Software Updates'

export interface Resource {
  id: string
  tab: ResourceTab
  title: string
  fileFormat: 'PDF' | 'Video' | 'Spreadsheet' | 'Image' | 'Document'
  uploadDate: string
}

export type UserRole = 'Dealer' | 'Dealer Manager' | 'Energy Consultant'

export interface PortalUser {
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
  modified: string
  status: AccountStatus
}

export interface AccountFile {
  name: string
  date: string
  type: 'Utility' | 'Archive' | 'Other'
}

export interface AccountNote {
  type: 'Site Status' | 'Proposal' | 'General'
  proposalNumber: string | null
  note: string
  createdBy: string
  modifiedOn: string
}

export interface ActivityEntry {
  activity: string
  modifiedBy: string
  modifiedOn: string
}

export interface Contact {
  name: string
  email: string
  phone: string
  modified: string
}

export interface Referral {
  name: string
  phone: string
  email: string
  relation: 'Brother' | 'Father' | 'Friend' | 'Mother'
  type: 'Homeowner' | 'Agent'
  modified: string
}

/** Everything the account page shows: the header, its sites and the eight tabs. */
export interface AccountDetail {
  account: Account
  sites: Site[]
  proposals: Proposal[]
  orders: Order[]
  files: AccountFile[]
  notes: AccountNote[]
  activity: ActivityEntry[]
  contacts: Contact[]
  referrals: Referral[]
}

/** The "Register for Account" form. Optional fields are sent empty. */
export interface Registration {
  companyName: string
  dba: string
  address: string
  unit: string
  city: string
  state: string
  zip: string
  ein: string
  registrationState: string
  website: string
  heardFrom: string
  firstName: string
  lastName: string
  email: string
  phone: string
  comments: string
}
