import type { AreaChoices, NewSite, ProjectDetails, Site } from '../../api/types'
import { stateCode, usStates } from '../../lib/usStates'
import { utilitiesFor } from './utilities'

/** Made-up community names. The real portal looks up the ones near the address. */
const hoaCommunities = [
  'Agave Bend (sample)',
  'Copper Wren Estates (sample)',
  'Cottonwood Hollow (sample)',
  'Desert Finch Village (sample)',
  'Juniper Flats (sample)',
  'Mesa Lark Commons (sample)',
  'Quail Lantern (sample)',
  'Saddle Creek North (sample)',
]

/** The permit offices (AHJ, authority having jurisdiction) an address may fall under. */
export function areaChoices(state: string, city: string): AreaChoices {
  const offices = city ? [`City of ${city}`] : []
  if (state === 'Arizona') offices.push('Maricopa County')
  return { ahjs: offices, hoaCommunities }
}

/** Nobody picked yet. The live form starts with Auto Send on. */
const noAgreement = { signeeEmails: [], autoSend: true }
const unanswered = {
  ahj: '',
  // The live form starts with both on.
  autoSelectAhj: true,
  autoSelectUtility: true,
  autoCalculate: true,
  monthlyUsage: [],
  desiredOffset: null,
  demandKw: null,
  utilityAccount: '',
  meterNumber: '',
  installType: '',
  hasHoa: null,
  hoaCommunity: '',
  installationAgreement: noAgreement,
  utilityPacket: noAgreement,
} satisfies Partial<ProjectDetails>

/** A sample site's details, read back from its record. Every sample address is in Arizona. */
export function detailsFromSite(site: Site): ProjectDetails {
  const [address = '', city = '', stateAndZip = ''] = site.address.split(', ')
  const [code = '', zip = ''] = stateAndZip.split(' ')
  const state = usStates.find((name) => stateCode(name) === code) ?? ''
  return {
    ...unanswered,
    type: site.type,
    companyName: site.companyName ?? '',
    siteName: site.siteName ?? '',
    address,
    unit: '',
    city,
    state,
    zip,
    county: '',
    ahj: `City of ${city}`,
    utility: site.utility,
    // On while the site's utility is still the address's best match.
    autoSelectUtility: utilitiesFor(state, zip)[0]?.name === site.utility,
    ratePlan: site.ratePlan ?? '',
    usagePeriod: 'Annual',
    energyBill: null,
    usageKwh: site.usageKwh || null,
    mainService: site.mainService,
  }
}

/** The answers from Add Site, as the new site's starting details. */
export function detailsFromNewSite(added: NewSite): ProjectDetails {
  const { type, companyName, siteName, address, unit, city, state, zip, county } = added
  const { utility, ratePlan, usagePeriod, energyBill, usageKwh } = added
  const { autoSelectUtility, autoCalculate, desiredOffset, demandKw } = added
  return {
    ...unanswered,
    type,
    companyName,
    siteName,
    address,
    unit,
    city,
    state,
    zip,
    county,
    utility,
    ratePlan,
    usagePeriod,
    energyBill,
    usageKwh,
    autoSelectUtility,
    autoCalculate,
    desiredOffset,
    demandKw,
    // Add Site doesn't ask, so a new site starts with the most common panel.
    mainService: { serviceRating: 200, mainBreaker: 200, busbarRating: 200 },
  }
}

function yearlyUsage({ usagePeriod, usageKwh, monthlyUsage }: ProjectDetails): number {
  if (usagePeriod === 'Detail')
    return Math.round(
      monthlyUsage.reduce((sum, m) => sum + (m.onPeak ?? 0) + (m.offPeak ?? 0) + (m.standard ?? 0), 0),
    )
  return Math.round((usageKwh ?? 0) * (usagePeriod === 'Monthly' ? 12 : 1))
}

/** The parts of a site's record that come from its details. */
export function siteFromDetails(details: ProjectDetails) {
  // "4" and "B" become "Unit 4" and "Unit B"; "Apt 4" and "#4" stay as they are.
  const unit = /^\w{1,4}$/.test(details.unit) ? `Unit ${details.unit}` : details.unit
  const street = [details.address, unit].filter(Boolean).join(' ')
  return {
    address: `${street}, ${details.city}, ${stateCode(details.state)} ${details.zip}`,
    utility: details.utility,
    usageKwh: yearlyUsage(details),
    mainService: details.mainService,
    type: details.type,
    companyName: details.type === 'Commercial' ? details.companyName || undefined : undefined,
    siteName: details.siteName || undefined,
    ratePlan: details.ratePlan,
    lastModified: new Date().toISOString(),
  } satisfies Partial<Site>
}
