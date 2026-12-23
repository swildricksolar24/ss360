import { useSyncExternalStore } from 'react'
import { sampleAccounts, type Role } from './sampleAccounts'

export interface SignedInUser {
  email: string
  /** Only the sample accounts have a name to start with. Any other email signs in without one. */
  name?: string
  /** A picture's address, once one is added in Settings. */
  photo?: string
  role: Role
  /** The dealership whose records they see. Null for the office, which sees every dealer's. */
  dealerId: string | null
}

const key = 'ss360-signed-in'
const listeners = new Set<() => void>()

function remember(user: SignedInUser) {
  sessionStorage.setItem(key, JSON.stringify(user))
  listeners.forEach((listener) => listener())
}

/** Any email that isn't a sample account's signs in as a dealer. */
const asDealer: Pick<SignedInUser, 'role' | 'dealerId' | 'name'> = {
  role: 'Dealer',
  dealerId: sampleAccounts[0].dealerId,
}

/** Remembers who signed in, until the browser tab closes. */
export function rememberUser(email: string) {
  const { name, role, dealerId } = sampleAccounts.find((a) => a.email === email.toLowerCase()) ?? asDealer
  remember({ email, name, role, dealerId })
}

/** The office's "Login as Dealer": from now on the portal is what that dealer sees. */
export function loginAsDealer({ id, name, email }: { id: string; name: string; email: string }) {
  remember({ email, name, role: 'Dealer', dealerId: id })
}

/** Keeps the name and picture in the app's header the same as in Settings. */
export function updateUser(change: Pick<SignedInUser, 'name' | 'photo'>) {
  remember({ ...toUser(sessionStorage.getItem(key)), ...change })
}

function toUser(saved: string | null): SignedInUser {
  if (saved) return { ...asDealer, ...(JSON.parse(saved) as SignedInUser) }
  const { email, name } = sampleAccounts[0]
  return { ...asDealer, email, name }
}

/** Who is signed in right now, outside of a component. */
export const signedInUser = () => toUser(sessionStorage.getItem(key))

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/**
 * Who is signed in. The prototype lets you open any page without signing in, as the first sample
 * account. Replace with the real session when sign-in is connected.
 */
export function useSignedInUser(): SignedInUser {
  return toUser(useSyncExternalStore(subscribe, () => sessionStorage.getItem(key)))
}

/** Whose view of the portal to show. */
export const useRole = (): Role => useSignedInUser().role
