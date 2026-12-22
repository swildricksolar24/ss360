import type { PostalAddress } from '../../api/types'
import type { Problems } from './useSettingsForm'

export const emptyAddress: PostalAddress = { address: '', unit: '', city: '', state: '', zip: '' }

/** Problems with an address, named "<prefix>.city" and so on. */
export function addressProblems(prefix: string, a: PostalAddress): Problems {
  return {
    [`${prefix}.address`]: a.address.trim() ? undefined : 'Enter the street address',
    [`${prefix}.city`]: a.city.trim() ? undefined : 'Enter the city',
    [`${prefix}.state`]: a.state ? undefined : 'Pick a state',
    [`${prefix}.zip`]: /^\d{5}$/.test(a.zip.trim()) ? undefined : 'Enter a 5-digit ZIP code',
  }
}
