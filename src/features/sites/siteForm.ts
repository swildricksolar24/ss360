import { useState } from 'react'
import type { FindUtilities } from '../../api/sites'
import type { NewSite, SiteType } from '../../api/types'
import { parseNumber } from '../../lib/parseNumber'
import { usageOrEstimate, useUtilityChoice, type UtilityChoice } from './useUtilityChoice'

export const emptySite = {
  type: 'Residential' as SiteType,
  companyName: '',
  siteName: '',
  address: '',
  unit: '',
  city: '',
  state: '',
  zip: '',
  county: '',
  /** Empty until picked by hand. The form uses the best match for the address until then. */
  utility: '',
  ratePlan: '',
  usagePeriod: 'Monthly' as NewSite['usagePeriod'],
  energyBill: '',
  /** null until typed. With Auto Calculate, the form estimates it from the bill until then. */
  usageKwh: null as string | null,
  /** On, the utility follows the address; picking one turns it off. */
  autoSelectUtility: true,
  /** On, the bill and the kWh fill each other in at the utility's average price. */
  autoCalculate: true,
  // Most systems are sized to cover the whole bill.
  desiredOffset: '100',
  demandKw: '',
}
export type SiteValues = typeof emptySite
type Field = keyof SiteValues
export type SiteErrors = Partial<Record<Field, string>>

/**
 * Nothing that describes a property has been typed or picked: no address, name, utility or bill. The
 * usage period alone doesn't count, and Residential is where Site Type starts.
 */
export function isBlankSite(v: SiteValues) {
  const typed = (['companyName', 'siteName', 'address', 'unit', 'city', 'zip', 'energyBill'] as const).some(
    (field) => v[field].trim() !== '',
  )
  return !typed && v.type === 'Residential' && !v.state && !v.utility && !v.ratePlan && !v.usageKwh?.trim()
}

/** Problems to fix before sending. A missing utility is explained by its own field at all times. */
function check(
  v: SiteValues,
  { utility, ratePlan }: UtilityChoice,
  usage: string,
  addressOnly: boolean,
): SiteErrors {
  const errors: SiteErrors = {}
  const need = (field: 'companyName' | 'address' | 'city', message: string) => {
    if (!v[field].trim()) errors[field] = message
  }
  if (v.type === 'Commercial') need('companyName', "Enter the site's company name")
  need('address', 'Enter the street address')
  need('city', 'Enter the city')
  if (!v.state) errors.state = 'Pick a state'
  if (!/^\d{5}$/.test(v.zip)) errors.zip = 'Enter a 5-digit ZIP code'
  // Add Account needs only the address; a utility picked by hand there still needs its rate plan.
  if (utility && !ratePlan && (!addressOnly || v.utility !== '')) errors.ratePlan = 'Pick a rate plan'
  if (Number.isNaN(parseNumber(v.energyBill))) errors.energyBill = 'Enter an amount, like 185'
  if (Number.isNaN(parseNumber(usage))) errors.usageKwh = 'Enter a number, like 1200'
  if (Number.isNaN(parseNumber(v.desiredOffset))) errors.desiredOffset = 'Enter a number, like 100'
  if (Number.isNaN(parseNumber(v.demandKw))) errors.demandKw = 'Enter a number, like 12'
  return errors
}

/**
 * The answers of the Add Site questions, on the Add New Site window and in Add Account. The utilities
 * on offer depend on the address. `addressOnly`: only the address is required (Add Account).
 */
export function useSiteForm(findUtilities: FindUtilities, { addressOnly = false } = {}) {
  const [values, setValues] = useState(emptySite)
  const [errors, setErrors] = useState<SiteErrors>({})
  const choice = useUtilityChoice(findUtilities, values, values)
  const price = choice.utility?.pricePerKwh
  const calculating = values.autoCalculate && price !== undefined
  // Without Auto Calculate, the usage is only what's typed.
  const usage = values.autoCalculate
    ? usageOrEstimate(values.usageKwh, values.energyBill, choice.utility)
    : (values.usageKwh ?? '')

  function set<K extends Field>(field: K, value: SiteValues[K]) {
    setValues((v) => ({ ...v, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  /** The bill, and with Auto Calculate on, the kWh it buys. */
  function setBill(text: string) {
    const bill = parseNumber(text)
    setValues((v) => ({
      ...v,
      energyBill: text,
      ...(calculating && !Number.isNaN(bill) && { usageKwh: bill ? String(Math.round(bill / price)) : '' }),
    }))
    setErrors((e) => ({ ...e, energyBill: undefined, usageKwh: undefined }))
  }
  /** The kWh, and with Auto Calculate on, what they cost. */
  function setKwh(text: string) {
    const kwh = parseNumber(text)
    setValues((v) => ({
      ...v,
      usageKwh: text,
      ...(calculating && !Number.isNaN(kwh) && { energyBill: kwh ? (kwh * price).toFixed(2) : '' }),
    }))
    setErrors((e) => ({ ...e, energyBill: undefined, usageKwh: undefined }))
  }
  /** Auto Select on the utility: back on, the address's best match is used again. */
  function setAutoSelect(on: boolean) {
    setValues((v) => ({ ...v, autoSelectUtility: on, ...(on && { utility: '' }) }))
  }

  /** Marks what to fix. Answers whether the site can be sent. */
  function validate() {
    const found = check(values, choice, usage, addressOnly)
    choice.retry()
    setErrors(found)
    return Object.keys(found).length === 0 && (addressOnly || choice.utility !== undefined)
  }

  /** The answers as they are sent. Call after `validate`. */
  function toSite(): NewSite {
    return {
      type: values.type,
      siteName: values.siteName.trim(),
      companyName: values.type === 'Commercial' ? values.companyName.trim() : '',
      address: values.address.trim(),
      unit: values.unit.trim(),
      city: values.city.trim(),
      state: values.state,
      zip: values.zip,
      county: values.county.trim(),
      // Without a rate plan the utility is only a guess from the address, so it isn't kept.
      utility: choice.ratePlan ? (choice.utility?.name ?? '') : '',
      ratePlan: choice.ratePlan,
      usagePeriod: values.usagePeriod,
      energyBill: parseNumber(values.energyBill),
      usageKwh: parseNumber(usage),
      autoSelectUtility: values.autoSelectUtility,
      autoCalculate: values.autoCalculate,
      desiredOffset: parseNumber(values.desiredOffset),
      demandKw: parseNumber(values.demandKw),
    }
  }

  /** Back to empty, with nothing marked. */
  function clear() {
    setValues(emptySite)
    setErrors({})
  }

  return {
    values,
    errors,
    set,
    setBill,
    setKwh,
    setAutoSelect,
    choice,
    usage,
    validate,
    toSite,
    clear,
    dirty: values !== emptySite,
    blank: isBlankSite(values),
  }
}
export type SiteForm = ReturnType<typeof useSiteForm>
