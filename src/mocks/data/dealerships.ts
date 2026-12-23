import { sampleAccounts } from '../../features/auth/sampleAccounts'
import { signedInUser } from '../../features/auth/signedInUser'

export interface Dealership {
  id: string
  company: string
  /** Solar Topps' contact for this dealer: the dealer relationship manager. */
  drm: string
}

/** Made-up dealerships. The first is the sample dealer's own. */
export const dealerships: Dealership[] = [
  { id: 'D1001', company: 'Sample Solar Co.', drm: 'Sam Whitaker' },
  { id: 'D1002', company: 'Copperline Energy (sample)', drm: 'Sam Whitaker' },
  { id: 'D1003', company: 'Mesa Bright Solar (sample)', drm: 'Greer Holt' },
  // No longer sell with Solar Topps, and have no accounts.
  { id: 'D1004', company: 'Juniper Ridge Solar (sample)', drm: 'Sam Whitaker' },
  { id: 'D1005', company: 'Canyon Watt Co. (sample)', drm: 'Greer Holt' },
]

/** The first number an account can have. Each dealership has the next hundred. */
export const firstAccount = 1_000_101

/** Whose account it is, by its number: C1000101 to C1000200 are the first dealership's, and so on. */
export const dealershipOf = (accountNumber: string): Dealership =>
  dealerships[Math.floor((Number(accountNumber.slice(1)) - firstAccount) / 100)] ?? dealerships[0]

/** Whose team a user is on. Those of the first dealership have no dealership in their id. */
export const dealershipOfUser = (userId: string): Dealership =>
  dealerships.find((d) => userId.startsWith(d.id)) ?? dealerships[0]

/** Whether the person signed in may see the dealership: a dealer their own, a DRM those they look after, the office all. */
export function isMyDealership({ id, drm }: Dealership) {
  const { dealerId, role, email } = signedInUser()
  // By the account's name, as the one in Settings can be changed.
  if (role === 'DRM') return drm === sampleAccounts.find((a) => a.email === email.toLowerCase())?.name
  return dealerId === null || id === dealerId
}

/** Whether they may see the account and what belongs to it. */
export const isMine = (accountNumber: string) => isMyDealership(dealershipOf(accountNumber))
