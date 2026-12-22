import type { AccountSource, NewAccount, PhoneType } from '../../api/types'
import { formatPhone, isPhone } from '../../lib/phone'
import { emailProblem } from '../auth/authRules'

export const phoneTypes: readonly PhoneType[] = ['Cell', 'Cell 2', 'Cell 3', 'Home', 'Work']
export const sources: readonly AccountSource[] = [
  'Canvassing',
  'Event',
  'Office',
  'Referral',
  'Self-generated',
  'SunPower',
  'Website',
]

/** The live form's character limits. */
export const accountLimits = { name: 100, email: 49, cc: 250, bcc: 250, referredBy: 30, company: 50 }

export interface PhoneRow {
  id: number
  type: PhoneType
  number: string
  /** null until picked. As on the live form, typing a number turns it on. */
  smsOptIn: boolean | null
}

export const emptyAccount = {
  name: '',
  email: '',
  cc: '',
  bcc: '',
  phones: [{ id: 1, type: 'Cell', number: '', smsOptIn: null }] as PhoneRow[],
  /** The id of the phone to call first. */
  primaryPhone: 1,
  source: 'Self-generated' as AccountSource,
  referredBy: '',
  role: 'Homeowner' as NewAccount['role'],
  isBusiness: false,
  company: '',
  title: '',
}
export type AccountForm = typeof emptyAccount

export const smsOn = (phone: PhoneRow) => phone.smsOptIn ?? phone.number.trim() !== ''

export type AccountErrors = Partial<Record<'name' | 'email' | 'cc' | 'bcc', string>> & {
  /** By phone id. */
  phones?: Record<number, string>
}

const emailList = (text: string) =>
  text
    .split(/[,;\s]+/)
    .map((email) => email.trim())
    .filter(Boolean)

function listProblem(text: string) {
  const bad = emailList(text).find((email) => emailProblem(email))
  return bad && `${bad} isn't a valid email. Put a comma between emails.`
}

/** What to fix before saving. Empty when all is well. */
export function accountErrors(v: AccountForm): AccountErrors {
  const errors: AccountErrors = {
    name: v.name.trim() ? undefined : "Enter the customer's full legal name",
    email: v.email.trim() ? emailProblem(v.email) : "Enter the customer's email",
    cc: listProblem(v.cc),
    bcc: listProblem(v.bcc),
  }
  const phones = v.phones.filter((p) => p.number.trim() && !isPhone(p.number))
  if (phones.length)
    errors.phones = Object.fromEntries(phones.map((p) => [p.id, 'Enter a 10-digit phone number']))
  return Object.fromEntries(Object.entries(errors).filter(([, problem]) => problem))
}

/** The form's answers as they are saved. Leaves out blank phones and answers that no longer apply. */
export function accountFromForm(v: AccountForm): NewAccount {
  const phones = v.phones.filter((p) => p.number.trim())
  const primary = phones.find((p) => p.id === v.primaryPhone) ?? phones[0]
  return {
    name: v.name.trim(),
    email: v.email.trim(),
    cc: emailList(v.cc),
    bcc: emailList(v.bcc),
    phones: phones.map((p) => ({
      type: p.type,
      number: formatPhone(p.number),
      smsOptIn: smsOn(p),
      primary: p === primary,
    })),
    source: v.source,
    referredBy: v.source === 'Referral' ? v.referredBy.trim() || null : null,
    role: v.role,
    company: v.isBusiness ? v.company.trim() || null : null,
    title: v.isBusiness ? v.title || null : null,
  }
}
