import type { Account, AccountSource, BestTime, ContactMethod, NewAccount } from '../../api/types'
import { emptyPerson, personErrors, personFromForm } from './person'

export const sources: readonly AccountSource[] = [
  'Canvassing',
  'Event',
  'Office',
  'Referral',
  'Self-generated',
  'SunPower',
  'Website',
]

/** The live form's character limit. */
export const maxReferredBy = 30

export const emptyAccount = {
  ...emptyPerson,
  source: 'Self-generated' as AccountSource,
  referredBy: '',
  role: 'Homeowner' as NewAccount['role'],
  /** Prototype only. Empty: the person adding the account. */
  accountRep: '',
  preferredContact: '' as ContactMethod | '',
  bestTime: '' as BestTime | '',
  /** Kept as the account's first note. */
  notes: '',
}
export type AccountForm = typeof emptyAccount

/** What to fix before saving. Empty when all is well. */
export const accountErrors = (v: AccountForm) => personErrors(v, "the customer's")

/** The form's answers as they are saved. Leaves out blank phones and answers that no longer apply. */
export function accountFromForm(v: AccountForm): NewAccount {
  return {
    ...personFromForm(v),
    source: v.source,
    referredBy: v.source === 'Referral' ? v.referredBy.trim() || null : null,
    role: v.role,
    accountRep: v.accountRep || null,
    preferredContact: v.preferredContact || null,
    bestTime: v.bestTime || null,
  }
}

const digits = (text: string) => text.replace(/\D/g, '')

/** An account that already has this email or one of these phone numbers, if there is one. */
export function findDuplicate(accounts: readonly Account[], v: AccountForm) {
  const email = v.email.trim().toLowerCase()
  const phones = v.phones.map((p) => digits(p.number)).filter((d) => d.length === 10)
  return accounts.find(
    (a) => (email !== '' && a.email.toLowerCase() === email) || phones.includes(digits(a.phone)),
  )
}
