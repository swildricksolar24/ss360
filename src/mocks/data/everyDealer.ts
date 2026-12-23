import { accounts, orders, proposals, sales, salesReport, sites, users } from './dealer'
import { others } from './otherDealers'

/** The sample dealer's records and the other dealerships'. Who may see which is up to `isMine`. */
export const every = {
  accounts: [...accounts, ...others.accounts],
  sites: [...sites, ...others.sites],
  proposals: [...proposals, ...others.proposals],
  orders: [...orders, ...others.orders],
  commissions: [...sales.summary, ...others.commissions],
  entries: [...sales.entries, ...others.entries],
  projects: [...salesReport.projects, ...others.projects],
  bonusTiers: salesReport.bonusTiers,
  users: [...users, ...others.users],
}
