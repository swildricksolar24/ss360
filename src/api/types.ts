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
  startedOn: string | null
  /** When it was completed or canceled. */
  completedOn: string | null
  /** Who in the office has it. */
  designer: string | null
}

/** A design request on its account, with the site it is for. */
export interface SiteDesignRequest extends DesignRequest {
  siteNumber: string
}

/** A dealer's own request in their Requests list, with the site and customer it is for. */
export interface MyRequest extends SiteDesignRequest {
  accountNumber: string
  customer: string
  /** The site's address, as on the Sites list. */
  address: string
}

/** One request with who sent it, for whom, and what they asked for. */
export interface DesignRequestDetail {
  request: DesignRequest
  account: Account
  site: Site
  dealer: string
  drm: string
  rep: Pick<PortalUser, 'email' | 'phone'> | null
  form: NewDesignRequest
  history: OrderEvent[]
}

/* ---------- Dealer view (docs/portal-map.md). Dates are ISO 8601 strings. ---------- */

export type DocumentStatus = 'Not Sent' | 'Sent' | 'Signed'
export type AccountStatus = 'Active' | 'Inactive'
export type SiteType = 'Residential' | 'Commercial'
export type SiteStatus = 'New Lead' | 'Contacted' | 'Proposal Sent' | 'Sold' | 'Lost'
export type ProposalType = 'Solar' | 'Add On' | 'Service'
/** Draft until its plans are generated. */
export type ProposalStatus = 'Draft' | 'Created' | 'Sent' | 'Accepted' | 'Canceled'
export type DesignStatus = 'Draft' | 'Requested' | 'Completed' | 'Invalid'
export type OrderStatus =
  | 'Pending Submission'
  | 'Pending Review'
  | 'Under Review'
  | 'Attention Required'
  | 'Approved'
  | 'Rejected'
  | 'Hold'
  | 'Canceled'
/** How the office's check of an order's documents stands. Engineering can also be "Under Review". */
export type DocumentReview = 'Pending Review' | 'Approved' | 'Rejected'
export type EngineeringReview = DocumentReview | 'Under Review'
export type CommissionStatus = 'Pending' | 'Partially Paid' | 'Paid'
export type AccountSource =
  'Canvassing' | 'Event' | 'Office' | 'Referral' | 'Self-generated' | 'SunPower' | 'Website'

export interface Account {
  /** e.g. "C1000101" */
  accountNumber: string
  name: string
  /** US format, e.g. "(602) 555-0101". Empty when not given. */
  phone: string
  email: string
  accountRep: string
  source: AccountSource
  siteCount: number
  /** Only business accounts have a company and a title. */
  company: string | null
  title: string | null
  proposalCount: number
  orderCount: number
  /** The account rep's role. */
  role: string
  /** Who referred them, when the source is Referral. */
  referralName: string | null
  /**
   * The rest of what Add Account asked, kept for Edit Account. Older sample accounts don't have them:
   * Edit Account then starts from `phone`, no copies and Homeowner.
   */
  cc?: string[]
  bcc?: string[]
  phones?: NewPerson['phones']
  /** Whether the customer owns the home or is an agent for it. */
  customerRole?: NewAccount['role']
  createdOn: string
  lastModified: string
  status: AccountStatus
}

export type PhoneType = 'Cell' | 'Cell 2' | 'Cell 3' | 'Home' | 'Work'

/** What Add Account sends. */
/** What's asked about anyone who is added: a customer, a contact or a referral. */
export interface NewPerson {
  name: string
  email: string
  /** Who else gets the emails sent to this person. */
  cc: string[]
  bcc: string[]
  phones: { type: PhoneType; number: string; smsOptIn: boolean; primary: boolean }[]
  /** Business accounts only. */
  company: string | null
  title: string | null
}

export interface NewAccount extends NewPerson {
  source: AccountSource
  /** Only when the source is Referral. */
  referredBy: string | null
  /** Prototype only: a referrer added from Referred By, kept under the account's Referrals. */
  newReferrer?: NewPerson | null
  role: 'Homeowner' | 'Agent'
  /**
   * Prototype only, not on the live form: who looks after the account. Left out or null, the person
   * adding it.
   */
  accountRep?: string | null
}

export interface NewContact extends NewPerson {
  role: 'Homeowner' | 'Agent' | null
  notes: string
}

export interface NewReferral extends NewPerson {
  /** How the customer knows them. */
  relation: Referral['relation']
  notes: string
}

/** Who can be told about a new note. */
export type NotifyPerson = 'Installer' | 'Dealer' | 'Energy Consultant' | 'DRM'

export interface NewNote {
  /** The site on screen when it was added. */
  siteNumber?: string | null
  /** The proposal it was added on, if any. */
  proposalNumber?: string
  note: string
  /** Stays at the top of the account's notes. */
  pinned: boolean
  /** Shows in a pop-up each time the account is opened. */
  popup: boolean
  notify: NotifyPerson[]
}

export interface NewFiles {
  /** The site on screen when they were added. */
  siteNumber?: string | null
  /** Each file's name, and whether it goes under Utility. The prototype doesn't upload the files themselves. */
  files: { name: string; utility: boolean }[]
}

/** An electrical panel's ratings, in amps. */
export interface MainService {
  serviceRating: number
  mainBreaker: number
  busbarRating: number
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
  mainService: MainService
  /** The dealer's own name for the site, when it has one. */
  siteName?: string
  /** Commercial sites only. */
  companyName?: string
  ratePlan?: string
  lastModified: string
}

/** A power company that serves an address. */
export interface Utility {
  name: string
  ratePlans: string[]
  /** Average price of a kWh in dollars, for estimating usage from a bill. */
  pricePerKwh: number
}

export interface NewSite {
  type: SiteType
  siteName: string
  /** Commercial sites only. */
  companyName: string
  address: string
  unit: string
  city: string
  /** Full name, e.g. "Arizona". */
  state: string
  zip: string
  county: string
  utility: string
  ratePlan: string
  /** What the bill and usage below cover. */
  usagePeriod: 'Monthly' | 'Annual'
  energyBill: number | null
  usageKwh: number | null
  /** As on the Details cards: Auto Select on the utility, Auto Calculate on the usage. */
  autoSelectUtility: boolean
  autoCalculate: boolean
  desiredOffset: number | null
  demandKw: number | null
}

/** One month of a utility bill. Either on-peak and off-peak, or standard, kWh. */
export interface MonthUsage {
  onPeak: number | null
  offPeak: number | null
  standard: number | null
  bill: number | null
  demandKw: number | null
}

/** Who signs a document, by the email they have on the account. */
/**
 * Who signs one of a site's documents. As on live: the installation agreement has the primary contact
 * and at most one more; the utility packet has one, the utility account holder.
 */
export interface AgreementSigner {
  /** The signees' emails, the account's primary contact first. Empty: nobody picked yet. */
  signeeEmails: string[]
  /** Send the document to the signees once the customer accepts the proposal. */
  autoSend: boolean
}

/** The Project Details form: everything kept about one site. Text is empty when not given. */
export interface ProjectDetails {
  /** Residential or Commercial. Changing it changes the site's type too. */
  type: SiteType
  /** Commercial sites only. */
  companyName: string
  siteName: string
  address: string
  unit: string
  city: string
  /** Full name, e.g. "Arizona". */
  state: string
  zip: string
  county: string
  /** The office that issues permits (authority having jurisdiction). */
  ahj: string
  /** Live's "Auto" on AHJ: the best match for the address, kept up as the address changes. */
  autoSelectAhj: boolean
  utility: string
  /** Live's "Auto Select" on Utility: the best match for the address, kept up as the address changes. */
  autoSelectUtility: boolean
  ratePlan: string
  /** Live's "Auto Calculate": typing the bill works out the kWh, and typing the kWh works out the bill. */
  autoCalculate: boolean
  /** What the bill and usage cover. "Detail" uses monthlyUsage instead. */
  usagePeriod: 'Monthly' | 'Annual' | 'Detail'
  energyBill: number | null
  usageKwh: number | null
  /** January to December, or empty when not used. */
  monthlyUsage: MonthUsage[]
  desiredOffset: number | null
  demandKw: number | null
  utilityAccount: string
  meterNumber: string
  mainService: MainService
  /** No longer asked on the account page (kept for sites that have it). */
  installType: string
  /** null until answered. No longer asked on the account page (kept for sites that have it). */
  hasHoa: boolean | null
  hoaCommunity: string
  installationAgreement: AgreementSigner
  utilityPacket: AgreementSigner
}

/** Choices that depend on a site's address. */
export interface AreaChoices {
  /** Permit offices, best match first. */
  ahjs: string[]
  hoaCommunities: string[]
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
  /** Left out of the list of proposals until someone shows it again. It's still in its account. */
  hidden?: boolean
}

export interface Order {
  proposalNumber: string
  accountNumber: string
  siteNumber: string
  accountRep: string
  name: string
  type: ProposalType
  planName: string
  acceptedOn: string
  submittedOn: string | null
  agreement: DocumentStatus
  utilityPacket: DocumentStatus
  /** Null until the order is submitted, like the engineering status. */
  documentStatus: DocumentReview | null
  engineeringStatus: EngineeringReview | null
  orderStatus: OrderStatus
  /** The dealership's name. */
  dealer: string
  /** Who in the office has the order. Null when nobody does. */
  processor: string | null
  /** What the office last sent it back for. Empty when it never was. */
  fixes: OrderFix[]
}

/** One thing the dealer has to fix before an order can be approved. */
export interface NewOrderFix {
  /** Its id in features/orders/fixReasons.ts. */
  reason: string
  /** What else the office has to say about it. Empty when the reason says it all. */
  note: string
}

export interface OrderFix extends NewOrderFix {
  id: string
  /** Who in the office asked for it, and when. */
  by: string
  on: string
  /** Who on the dealer's side took care of it. Null until then. */
  done: { by: string; on: string } | null
}

/** Someone in the office an order can be assigned to. */
export interface Processor {
  id: string
  name: string
}

export interface OrderAssignment {
  to: string
  on: string
  by: string
}

/** Why an order is on hold or canceled. */
export interface OrderStop {
  by: string
  on: string
  reason: string
}

/** One line of an order's status history. */
export interface OrderEvent {
  activity: string
  on: string
  by: string
}

/** Who can be told when an order is canceled or put on hold. */
export type StopNotify = 'Dealer' | 'DRM' | 'Account Rep'

/** What Cancel Order and Place on Hold send. */
export interface NewOrderStop {
  reason: string
  notify: StopNotify[]
}

export interface Commission {
  /** e.g. "AG-20461" */
  agreementNumber: string
  /** The proposal it was earned on. */
  proposalNumber: string
  accountNumber: string
  accountRep: string
  name: string
  netCommission: number
  paid: number
  pending: number
  status: CommissionStatus
  approvedOn: string
  /** Commercial sites only. */
  siteCompanyName?: string | null
  /** When its order was submitted. */
  submittedOn?: string | null
  orderStatus?: OrderStatus | null
}

/** Live's names. Only Due and Advance count as paid. */
export type PaymentType = 'Due' | 'Advance' | 'Back Charge' | 'Adjustment'

/** One line of accounting on a commission. */
export interface CommissionEntry {
  id: string
  agreementNumber: string
  proposalNumber: string
  accountNumber: string
  name: string
  type: PaymentType
  /** Above zero for a back charge too. Only an adjustment can be below it. */
  amount: number
  /** The half of the commission it belongs to. */
  appliedTo: 'M1' | 'M2'
  category: 'Markup' | 'COS'
  /** Back charges go by Account or Invoice. An adjustment has none. */
  method: 'ACH' | 'Check' | 'Account' | 'Invoice' | null
  postedOn: string
  notes: string
  accountRep: string
  /** The dealership's name, for the office. */
  dealer?: string
}

export interface OrderCommission {
  systemCost: number
  markup: number
  cos: number
  discount: number
  financeCost: number
  salesPrice: number
  backCharged: number
  net: number
  paid: number
  pending: number
  payments: CommissionEntry[]
}

/** What the office has checked on an order, by the ids in features/orders/orderReview.ts. */
export interface OrderReview {
  answers: Partial<Record<string, string>>
  notes: Partial<Record<string, string>>
}

export interface OrderEquipment {
  qty: number
  description: string
  /** "Module", "Inverter", "Battery" and so on. */
  type: string
  model: string | null
  maker: string | null
  hasSpecification: boolean
  hasWarranty: boolean
}

/** A submitted order. The proposal it came from is asked for separately. */
export interface OrderDetail {
  order: Order
  /** Whether a lender pays, so its approval is checked too. */
  financed: boolean
  /** The dealer's contact at Solar Topps. */
  drm: string
  /** Oldest first. The last one has the order now. */
  assignments: OrderAssignment[]
  /** While the order is on hold or canceled. */
  stop: OrderStop | null
  /** Oldest first. */
  history: OrderEvent[]
  equipment: OrderEquipment[]
  review: OrderReview
  projectNumber: string
  /** Null until the office has set up the commission. */
  agreementNumber: string | null
  /** The phase the order is in, or "Completed". */
  stage: string
  /** Each task's status, and its dates or answers, by the ids in features/orders/orderPhases.ts. */
  progress: Partial<Record<string, string>>
  commission: OrderCommission | null
}

export interface SalesData {
  summary: Commission[]
  entries: CommissionEntry[]
}

export type DashboardFilter = 'documentsNotSent' | 'readyToSubmit' | 'requiresAttention' | 'manualAccept'

export interface DashboardRow {
  proposalNumber: string
  accountNumber: string
  siteNumber: string
  accountRep: string
  accountName: string
  acceptedOn: string | null
  agreement: DocumentStatus
  utilityPacket: DocumentStatus
  /** What is still to fix on an order that was sent back, in words. */
  toFix: string[]
  /** Which stat cards this row is counted in. */
  filters: DashboardFilter[]
}

export interface DashboardData {
  commissionsLast30Days: number
  rows: DashboardRow[]
}

/** What the office's dashboard cards count. */
export interface OfficeDashboard {
  orders: Order[]
  /** Shared with the customer, and accepted by hand. */
  toAccept: ProposalToAccept[]
}

/** What a DRM's dashboard cards count, for their own dealers. */
export interface DrmDashboard extends OfficeDashboard {
  /** Commissions the installer paid in the last 15 days. */
  payments: CommissionPayment[]
}

/** An entry on the DRM's dashboard. */
export type CommissionPayment = CommissionEntry & { dealer: string }

export interface ProposalToAccept extends Pick<
  Proposal,
  'proposalNumber' | 'accountNumber' | 'accountRep' | 'name' | 'type'
> {
  dealer: string
  /** The plan that was shared. */
  planName: string
}

/** A step of the monthly bonus: sell more than `overKw` in a month and every watt earns `perWatt`. */
export interface BonusTier {
  name: string
  overKw: number
  perWatt: number
}

export interface SalesReport {
  projects: SalesReportRow[]
  bonusTiers: BonusTier[]
}

export interface SalesReportRow {
  /** The dealership's name. */
  dealer: string
  /** The accepted proposal the project came from. */
  proposalNumber: string
  accountNumber: string
  name: string
  address: string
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

export interface PortalUser {
  id: string
  name: string
  email: string
  phone: string
  role: string
  modified: string
  status: UserStatus
}

/** Someone who runs a dealership, on the office's Users page. */
export interface Dealer extends PortalUser {
  dealerId: string
  company: string
}

/** What a dealership gave when it signed up. */
export interface CompanyInfo {
  registeredAs: string
  legalName: string
  dba: string
  /** The name on its proposals. */
  displayName: string
  ein: string
  structure: string
  yearEstablished: string
  registrationState: string
  businessType: string
  expectedVolume: string
  employees: string
  additionalInfo: string
  address: string
  address2: string
  city: string
  state: string
  zip: string
  country: string
  heardFrom: string
  /** Who told them about Solar Topps, if it was a person. */
  referredBy: string
}

export interface DealerDetail {
  dealer: Dealer
  company: CompanyInfo
}

/** Someone who is locked can't sign in, but is still on the team. */
export type UserStatus = AccountStatus | 'Locked'

/** One user with everything Edit User shows. */
export interface UserDetail {
  user: PortalUser
  /** The role they have now, even if it can't be given to anyone new. */
  role: PortalRole
  /** What their proposals start with. */
  defaults: Record<ProjectKind, ProposalDefaults>
  /** Why they were deactivated. */
  deactivateNotes: string
}

export interface AccountFile {
  id: string
  /** The site it's about. Left out or null: about the whole account, so it shows on every site. */
  siteNumber?: string | null
  name: string
  date: string
  type: 'Utility' | 'Archive' | 'Other'
  addedBy?: string
}

export interface AccountNote {
  id: string
  /** The site it's about. Left out or null: about the whole account, so it shows on every site. */
  siteNumber?: string | null
  type: 'Site Status' | 'Proposal' | 'General'
  proposalNumber: string | null
  note: string
  /** Stays at the top of the list. */
  pinned?: boolean
  /** Shows in a pop-up each time the account is opened. */
  popup?: boolean
  createdBy: string
  modifiedOn: string
}

export interface ActivityEntry {
  id: string
  /** The site it's about. Left out or null: about the whole account, so it shows on every site. */
  siteNumber?: string | null
  activity: string
  modifiedBy: string
  modifiedOn: string
}

export interface Contact {
  id: string
  name: string
  email: string
  phone: string
  /** Their job title, shown when they sign a document. */
  title?: string | null
  modified: string
}

export interface Referral {
  id: string
  name: string
  phone: string
  email: string
  relation: 'Brother' | 'Father' | 'Friend' | 'Mother' | null
  /** null until known. Add Referral doesn't ask. */
  type: 'Homeowner' | 'Agent' | null
  modified: string
}

export type ProposalSystem = 'Solar + Battery' | 'Solar Only' | 'Battery Only'

/** What a dealer asks the design team for. Answers that don't apply to the system are left empty. */
export interface NewDesignRequest {
  siteNumber: string
  system: ProposalSystem
  panels: string[]
  panelQty: number | null
  desiredOffset: number | null
  inverters: string[]
  batteries: string[]
  batteryQty: number | null
  /** Tesla batteries only. */
  expansionPackQty: number | null
  batteryLocations: string[]
  mainService: MainService
  notes: string
  /** File names. The prototype doesn't upload the files themselves. */
  attachments: string[]
}

/** What a dealer sends to ask for a site survey. */
export interface NewSurveyRequest {
  siteNumber: string
  note: string
  /** File names. The prototype doesn't upload the files themselves. */
  attachments: string[]
}

/** Everything the account page shows: the header, its sites and what the tabs list. Chats load on their own. */
/** How to reach someone about an account: its rep, or the dealer the rep works for. */
export interface RepContact {
  name: string
  role: string
  phone: string
  email: string
}

/**
 * Who looks after an account. `rep` is null when the dealer looks after it themselves; an energy
 * consultant's card shows their dealer too.
 */
export interface AccountRepInfo {
  rep: RepContact | null
  dealer: RepContact & { company: string }
}

export interface AccountDetail {
  account: Account
  sites: Site[]
  proposals: Proposal[]
  designRequests: SiteDesignRequest[]
  orders: Order[]
  files: AccountFile[]
  notes: AccountNote[]
  activity: ActivityEntry[]
  contacts: Contact[]
  referrals: Referral[]
}

/** One release of the portal, for the Software Updates window. */
export interface SoftwareUpdate {
  releasedOn: string
  topics: { title: string; changes: string[] }[]
}

/** One team in the Support panel. */
export interface SupportContact {
  team: string
  phones: string[]
  email: string
  /** Dealers can book a meeting with this team. */
  takesMeetings?: boolean
}

/** The "Report an Issue" form. Prototype only: files are named, never uploaded. */
export interface IssueReport {
  issue: string
  /** The address of the page the problem is on. */
  page: string
  screenshot: { name: string; size: number } | null
  recording: { name: string; size: number } | null
}

/** Settings are kept apart for the two kinds of project. */
export type ProjectKind = 'residential' | 'commercial'

export interface PostalAddress {
  address: string
  unit: string
  city: string
  state: string
  zip: string
}

/** The optional parts of a proposal, by the live portal's names. */
export type ProposalPart =
  | 'cashFlow'
  | 'costBreakdown'
  | 'manufacturerDetails'
  | 'payment'
  | 'pricePerWatt'
  | 'proposalName'
  | 'stfBuyout'

/** Settings → Dealer Information. */
export interface DealerInfo {
  /** A picture's address, or null for none. */
  photo: string | null
  name: string
  /** The sign-in email. Can't be changed here. */
  email: string
  phone: string
  position: string
  /** Can't be changed here. */
  drm: string
  /** Send from this address, or null to send from the portal's no-reply address. */
  ownEmail: string | null
  signature: string
  /** Company name, DBA, which one shows, and EIN can't be changed here. */
  companyName: string
  dba: string
  displayName: 'companyName' | 'dba'
  ein: string
  nameInProposal: string
  address: PostalAddress
  /** null when bills go to the company address. */
  billingAddress: PostalAddress | null
  bankName: string
  accountNumber: string
  routingNumber: string
  showInProposal: Record<ProjectKind, ProposalPart[]>
}

export interface PlanChoice {
  company: string
  name: string
}

/** What a new proposal starts with. */
export interface ProposalDefaults {
  useForNew: boolean
  markupType: 'percent' | 'costPerWatt'
  systemMarkup: number | null
  batteryMarkup: number | null
  addersMarkup: number | null
  mainServiceMarkup: number | null
  hideCosts: boolean
  panelMaker: string
  panelModel: string
  inverterMaker: string
  inverterModel: string
  assembly: string
  /** Plans A to D. */
  solarPlans: PlanChoice[]
  addOnPlans: PlanChoice[]
}

/** Settings → System: the dealer's own defaults, and what each new user starts with. */
export interface SystemSettings {
  own: Record<ProjectKind, ProposalDefaults>
  newUser: Record<ProjectKind, ProposalDefaults>
}

/** What the System tab's lists offer. Models, assemblies and plans depend on the company picked. */
export interface SystemChoices {
  panels: Record<string, string[]>
  inverters: Record<string, string[]>
  assemblies: { name: string; panelMaker: string; inverterMaker: string }[]
  plans: Record<string, string[]>
}

/** Saved choices, and the one in use. */
export interface SavedPick {
  saved: string[]
  picked: string
}

/** Settings → Proposals: how proposals look. */
export interface ProposalBranding {
  logo: string | null
  primaryColor: SavedPick
  secondaryColor: SavedPick
  template: Record<ProjectKind, string>
  /** Pictures' addresses, or "default" for the portal's own picture. */
  background: Record<ProjectKind, { solar: SavedPick; addOn: SavedPick }>
}

/** Something that can be added to a proposal. */
export interface CatalogItem {
  id: string
  name: string
  /** Its manufacturer, unit or type. */
  detail: string
  /** For one, in dollars. */
  price: number
  /** Items are listed by group. Empty when there are none. */
  group: string
  /** A line about it: what it covers or when it applies. */
  info?: string
  /** Main service work only: the most the main panel can take once it's done, in amps. */
  maxBackfeed?: number
}

/** Which way the panels of an array are turned. */
export type PanelOrientation = 'Portrait' | 'Landscape'

/** A cost the office sets, e.g. "Permit Fees". */
export interface ProposalFee {
  name: string
  amount: number
}

/** The equipment and extras on offer in a proposal, with their prices. */
export interface ProposalCatalog {
  /** Watts, by panel model. */
  panelWatts: Record<string, number>
  /** Size by inverter model, or null for one on each panel. */
  inverterKw: Record<string, number | null>
  /** Dollars for each panel, by assembly. */
  assemblyPrice: Record<string, number>
  /** What each assembly is made of and what to know about it. */
  assemblyInfo: Record<string, string>
  /** What 1 kW of panels facing south makes in a year. */
  kwhPerKw: number
  batteries: CatalogItem[]
  adders: CatalogItem[]
  /** Ids of the adders every new proposal starts with. */
  startingAdders: string[]
  mainService: CatalogItem[]
  /** What a proposal can allow money for, and the most for each, in dollars. */
  allowances: { type: string; max: number }[]
  /** Extra costs on every proposal. */
  fees: ProposalFee[]
  rebates: { code: string; amount: number }[]
  /** The installer's cost is for each kW of the system, the equipment's is for all of it. */
  warranties: Record<WarrantyKind, WarrantyTerms>
}

export type WarrantyKind = 'panel' | 'inverter' | 'battery' | 'roof' | 'workmanship' | 'racking'
/** How long a warranty lasts, and the longer ones to pick instead. */
export interface WarrantyTerms {
  standardYears: number
  extended: { years: number; cost: number }[]
}

/** What an array loses to each cause, in percent. */
export interface SystemLosses {
  soiling: number
  shading: number
  snow: number
  mismatch: number
  wiring: number
  connections: number
  lightDegradation: number
  nameplate: number
  age: number
  availability: number
}

interface ItemQuantity {
  id: string
  qty: number
}

/** What Add Proposal sends. Amounts are in dollars, null when not given. */
export interface NewProposal {
  proposalName: string
  kind: 'solar' | 'addOn' | 'service'
  /** Service proposals only: whether Solar Topps installed the system. */
  existingCustomer: boolean | null
  panelMaker: string
  panelModel: string
  inverterMaker: string
  inverterModel: string
  /** The inverter follows the size of the system. */
  autoInverter: boolean
  arrays: {
    assembly: string
    installType: string
    azimuth: number
    pitch: number
    qty: number
    /** Left out for Portrait. */
    orientation?: PanelOrientation
    /** Left out for the standard ones. */
    losses?: SystemLosses
  }[]
  batteries: ItemQuantity[]
  adders: ItemQuantity[]
  mainService: ItemQuantity[]
  /** The main panel's ratings for this proposal. Left out for the site's own. */
  mainServicePanel?: MainService | null
  commissionPerWatt: number | null
  commissionLumpSum: number | null
  allowances: { type: string; amount: number }[]
  downPayment: number | null
  consultantDiscount: number | null
  dealerDiscount: number | null
  rebateCode: string | null
  /** The optional parts the customer sees. */
  show: ProposalPart[]
  /** How many years, for each one that isn't standard: by battery id, or 'roof' or 'workmanship'. */
  extendedWarranties: Record<string, number>
  /** An uploaded picture of the design, as a data URL. Left out or null for none. */
  designImage?: string | null
  /** Where on the map the design goes. Left out or null until it's set. */
  designLocation?: DesignLocation | null
}

export interface DesignLocation {
  address: string
  /** The pin's place on the map, in percent from the left and the top. A real map would have coordinates. */
  x: number
  y: number
}

/** One way to pay for a proposal's system, as the live portal's plan cards show it. Amounts are in dollars. */
export interface ProposalPlan {
  /** A to D. */
  letter: string
  /** The lender. */
  company: string
  name: string
  status: 'Not Sent' | 'Sent' | 'Accepted'
  systemCost: number
  promotionalDiscount: number
  grossCost: number
  pricePerWatt: number | null
  kwhCost: number | null
  initialInvestment: number
  /** This and the next four are null when the system is bought outright. */
  amountFinanced: number | null
  monthlyPayment: number | null
  /** If the tax credit isn't paid toward the loan. */
  monthlyPaymentItcUnpaid: number | null
  termMonths: number | null
  apr: number | null
  incentives: number
  rebate: number
  allowance: number
  commission: number
  specialDiscount: number
  netCost: number
}

export type ProposalDocument = 'agreement' | 'utilityPacket'

/** How a plan goes to the customer: by email, by text or both. A link to the proposal is added to each. */
export interface PlanShare {
  email: { to: string[]; cc: string[]; bcc: string[]; subject: string; message: string } | null
  text: { to: string[]; message: string } | null
}

/** Plan A's credit check. The customer fills in the finance company's own form. */
export interface CreditCheck {
  /** The finance company it was for. Another one needs its own. */
  company: string
  status: 'Application Sent' | 'Approved' | 'Declined'
  /** The most it lends, in dollars. Null until it answers, like the date it runs out. */
  limit: number | null
  expiresOn: string | null
  updatedOn: string
}

/** One plan of a proposal as the customer sees it. It never has the commission or what the dealer pays. */
export interface CustomerProposal {
  proposalNumber: string
  /** Null when the dealer leaves it off. */
  proposalName: string | null
  kind: NewProposal['kind']
  date: string
  customer: { name: string; address: string; utility: string }
  dealer: { company: string; consultant: string; phone: string }
  look: { logo: string | null; primaryColor: string; secondaryColor: string; background: string }
  plan: Omit<ProposalPlan, 'commission' | 'status'>
  system: {
    kw: number
    /** In a year, like the usage. */
    productionKwh: number
    usageKwh: number
    /** What the utility charges for a kWh now, in dollars. */
    pricePerKwh: number
    arrays: { qty: number; orientation?: PanelOrientation }[]
    image: string | null
    location: DesignLocation | null
  }
  equipment: { type: string; name: string; maker: string; qty: number; warrantyYears: number | null }[]
  warranties: { covers: string; years: number }[]
  /** The optional parts the dealer picked. */
  show: ProposalPart[]
}

/** The dealer agreed to what approval takes, by submitting the order. */
export interface Acknowledgement {
  by: string
  on: string
}

/** Seen by both the dealer and the order processing team. */
export interface OrderNote {
  id: string
  note: string
  by: string
  on: string
}

/** A proposal's own page. */
/** An item on a proposal, with what one costs. */
export interface ProposalItem {
  /** Its id in the catalog. */
  id: string
  name: string
  /** Its manufacturer, unit or type. */
  detail: string
  qty: number
  price: number
  info?: string
  /** Main service work only: see CatalogItem. */
  maxBackfeed?: number
}

export interface ProposalWarranty {
  covers: string
  /** For a battery, which one. Each has its own warranty. */
  itemId?: string
  type: string
  years: number
  cost: number
}

/** What a proposal's system is made of and costs, worked out by the portal. Amounts are in dollars. */
export interface ProposalBreakdown {
  arrays: (NewProposal['arrays'][number] & { kw: number; kwh: number; cost: number })[]
  batteries: ProposalItem[]
  adders: ProposalItem[]
  mainService: ProposalItem[]
  /** The breaker the inverter needs, in amps. Null without panels. */
  powerOutput: number | null
  baseCost: number
  commission: number
  /** Per watt, or null without panels. */
  basePpw: number | null
  systemPpw: number | null
  fees: ProposalFee[]
  rebate: number
  equipmentWarranty: ProposalWarranty[]
  installerWarranty: ProposalWarranty[]
}

export interface SavedProposal {
  proposal: Proposal
  /** What was filled in, for editing or copying it. */
  content: NewProposal
  equipment: { part: string; name: string; qty: number }[]
  breakdown: ProposalBreakdown
  /** In a year. */
  productionKwh: number
  /** Up to four. Only the accepted one once there is one. */
  plans: ProposalPlan[]
  /** Taken off, but remembered, so they can be put back as they were. */
  removedPlans: ProposalPlan[]
  /** Those that were there when another was accepted, to look back at. Empty until then. */
  otherPlans: ProposalPlan[]
  /** The email each document goes to, from the site's project details. */
  signers: Record<ProposalDocument, string>
  /** Others already accepted for the same site, by number. One of them has to go before this one is accepted. */
  acceptedForSite: string[]
  /** Null until the order is first submitted. */
  acknowledgement: Acknowledgement | null
  /** Oldest first. */
  orderNotes: OrderNote[]
  /** Null until the first credit check. */
  credit: CreditCheck | null
  /** The site's files that are part of this proposal, and so of its order. */
  files: AccountFile[]
  /** Everything on file for the site, to link more from. */
  siteFiles: AccountFile[]
  /** When the order was last submitted. */
  submittedOn: string | null
  /** What the office sent the order back for (see Order). */
  fixes: OrderFix[]
}

/** A saved settings form, and the portal's standard values for "Reset to Default". */
export interface WithStandard<T> {
  saved: T
  standard: T
}

export type Permission = 'read' | 'write' | 'delete'
/** What a role allows, by feature (see features/users/permissions.ts). Nothing is allowed for one left out. */
export type RolePermissions = Record<string, Permission[]>

/** A new role, from Add Role. */
export interface NewRole {
  name: string
  permissions: RolePermissions
}

/** A new user, from Add User. */
export interface NewUser {
  name: string
  email: string
  phone: string
  roleId: string
  /** Set when the role's permissions were changed for this user. They get this role instead. */
  newRole: NewRole | null
  /** What their proposals start with. */
  defaults: Record<ProjectKind, ProposalDefaults>
}

/** A change to a user, from Edit User. The email they sign in with can't be changed. */
export interface UserUpdate extends Omit<NewUser, 'email'> {
  deactivateNotes: string
}

/** A row on Settings → Roles. */
export interface PortalRole extends NewRole {
  id: string
  modified: string
  status: AccountStatus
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

/** Someone in the chat between a dealer and the Solar Topps team. */
export interface ChatMember {
  id: string
  name: string
  /** What they do, as the chat shows it, e.g. "Project Manager". */
  role: string
  online: boolean
}

export type ChatFileKind = 'image' | 'video' | 'audio' | 'document'

export interface ChatFile {
  name: string
  /** Size in bytes. */
  size: number
  kind: ChatFileKind
  /** Where to see or download it. Prototype only: an added file's address works until the page reloads. */
  url: string
}

/** An account, site or proposal named in a message, which opens its page. */
export interface ChatLink {
  /** As it is written in the message, e.g. "Site #101-0001-01". */
  label: string
  to: string
}

export interface ChatLinkSuggestion extends ChatLink {
  group: 'Accounts' | 'Sites' | 'Proposals'
  detail: string
}

export interface ChatReaction {
  emoji: string
  /** Ids of the members who reacted. */
  by: string[]
}

export interface ChatMessage {
  id: string
  /** The sender's member id. */
  from: string
  sentAt: string
  text: string
  files: ChatFile[]
  links: ChatLink[]
  /** The id of the message this one answers. */
  replyTo?: string
  edited?: boolean
  reactions: ChatReaction[]
  /** Who has seen it, other than its sender. */
  seenBy: { member: string; at: string }[]
}

export interface Chat {
  /** The signed-in person's member id. */
  me: string
  members: ChatMember[]
  /** Oldest first. */
  messages: ChatMessage[]
  /** The last message the signed-in person has read. */
  lastReadId: string | null
  /** The member who is writing something right now. */
  typing: string | null
}

/** Someone the office can write to, and how their conversation stands. */
export interface ChatPerson {
  id: string
  name: string
  role: string
  company: string
  phone: string
  email: string
  online: boolean
  favorite: boolean
  /** The newest message, if there is one. */
  lastMessage: { text: string; sentAt: string } | null
  unread: number
  /** An unread message names whoever is signed in. */
  mentioned: boolean
}

/** Someone a message to several people went to. */
export type CampaignContact = Pick<ChatPerson, 'id' | 'name' | 'role' | 'online'>

/** One message sent to several people, each in their own conversation. Live calls it a campaign. */
export interface ChatCampaign {
  id: string
  name: string
  text: string
  files: ChatFile[]
  sentAt: string
  contacts: CampaignContact[]
}
export type NewChatCampaign = Pick<ChatCampaign, 'id' | 'name' | 'text' | 'files'> & { contactIds: string[] }

/** A message to send. The sender picks its id, so sending it again never makes a second one. */
export type NewChatMessage = Pick<ChatMessage, 'id' | 'text' | 'files' | 'links' | 'replyTo'>
