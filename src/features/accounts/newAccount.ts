import type { Account, AccountSource, NewAccount } from '../../api/types'
import { emptyPerson, personErrors, personFromForm, type PhoneRow } from './person'
import { referrerPerson, type NewReferrer } from './referrer'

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
  /** Added from Referred By, to save under the account's Referrals. */
  newReferrer: null as NewReferrer | null,
  role: 'Homeowner' as NewAccount['role'],
  /** Prototype only. Empty: the person adding the account. */
  accountRep: '',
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
    // Only while they're still the one picked.
    newReferrer:
      v.source === 'Referral' && v.newReferrer && v.newReferrer.name === v.referredBy.trim()
        ? referrerPerson(v.newReferrer)
        : null,
    role: v.role,
    accountRep: v.accountRep || null,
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

/** An account's answers as Edit Account starts with them. Older accounts only have one phone. */
export function accountToForm(account: Account): AccountForm {
  const phones: PhoneRow[] = account.phones?.length
    ? account.phones.map((p, i) => ({ id: i + 1, type: p.type, number: p.number, smsOptIn: p.smsOptIn }))
    : account.phone
      ? [{ id: 1, type: 'Cell', number: account.phone, smsOptIn: true }]
      : emptyPerson.phones
  const primary = account.phones?.findIndex((p) => p.primary) ?? -1
  return {
    ...emptyAccount,
    name: account.name,
    email: account.email,
    cc: (account.cc ?? []).join(', '),
    bcc: (account.bcc ?? []).join(', '),
    phones,
    primaryPhone: primary >= 0 ? primary + 1 : 1,
    isBusiness: account.company !== null,
    company: account.company ?? '',
    title: account.title ?? '',
    source: account.source,
    referredBy: account.referralName ?? '',
    role: account.customerRole ?? 'Homeowner',
    accountRep: account.accountRep,
  }
}
