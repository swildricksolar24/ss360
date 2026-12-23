import type { CompanyInfo, PortalUser } from '../../api/types'
import { dealershipOfUser, dealerships } from './dealerships'

const structures = ['LLC', 'Corporation', 'Sole Proprietorship'] as const
const heard = ['Referral', 'Website', 'Trade show', 'Social media'] as const

/** What a dealership gave when it signed up. Made up, and the EINs can't be real ones. */
export function companyInfo(user: PortalUser): CompanyInfo {
  const { id, company } = dealershipOfUser(user.id)
  const n = dealerships.findIndex((d) => d.id === id)
  const name = company.replace(' (sample)', '').replace(/ Co\.$/, '')
  return {
    registeredAs: 'Company',
    legalName: `${name} ${n % 3 === 1 ? 'Inc.' : 'LLC'}`,
    dba: name,
    displayName: name,
    ein: `00-00000${10 + n}`,
    structure: structures[n % 3 === 1 ? 1 : 0],
    yearEstablished: String(2012 + n * 2),
    registrationState: 'Arizona',
    businessType: n % 2 ? 'Installer' : 'Sales organization',
    expectedVolume: `${(n + 2) * 25} projects`,
    employees: String(5 + n * 4),
    additionalInfo: '',
    address: `${1200 + n * 310} Sample Street`,
    address2: n % 2 ? 'Suite 200' : '',
    city: ['Phoenix', 'Tempe', 'Mesa', 'Prescott', 'Page'][n] ?? 'Phoenix',
    state: 'AZ',
    zip: ['85003', '85281', '85201', '86301', '86040'][n] ?? '85003',
    country: 'United States',
    heardFrom: heard[n % heard.length],
    referredBy: heard[n % heard.length] === 'Referral' ? 'Avery Stone' : '',
  }
}
