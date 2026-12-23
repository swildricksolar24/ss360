import type { NewPerson, PhoneType } from '../../api/types'
import { formatPhone, isPhone } from '../../lib/phone'
import { emailProblem } from '../auth/authRules'

/** What Add Account, Add Contact and Add Referral all ask about someone. */

export const phoneTypes: readonly PhoneType[] = ['Cell', 'Cell 2', 'Cell 3', 'Home', 'Work']

/** The live forms' character limits. */
export const personLimits = { name: 100, email: 49, cc: 250, bcc: 250, company: 50, notes: 500 }
/** The live forms take this many emails in CC, and as many in BCC. */
const maxCopies = 10

export interface PhoneRow {
  id: number
  type: PhoneType
  number: string
  /** null until picked. As on the live form, typing a number turns it on. */
  smsOptIn: boolean | null
}

export const emptyPerson = {
  name: '',
  email: '',
  cc: '',
  bcc: '',
  phones: [{ id: 1, type: 'Cell', number: '', smsOptIn: null }] as PhoneRow[],
  /** The id of the phone to call first. */
  primaryPhone: 1,
  isBusiness: false,
  company: '',
  title: '',
}
export type PersonForm = typeof emptyPerson

export const smsOn = (phone: PhoneRow) => phone.smsOptIn ?? phone.number.trim() !== ''

export type PersonErrors = Partial<Record<'name' | 'email' | 'cc' | 'bcc', string>> & {
  /** By phone id. */
  phones?: Record<number, string>
}

const emailList = (text: string) =>
  text
    .split(/[,;\s]+/)
    .map((email) => email.trim())
    .filter(Boolean)

function listProblem(text: string) {
  const emails = emailList(text)
  const bad = emails.find((email) => emailProblem(email))
  if (bad) return `${bad} isn't a valid email. Put a comma between emails.`
  if (emails.length > maxCopies) return `Use up to ${maxCopies} emails.`
}

/** What to fix before saving. Empty when all is well. `whose` is how the messages put it. */
export function personErrors(v: PersonForm, whose = 'their'): PersonErrors {
  const errors: PersonErrors = {
    name: v.name.trim() ? undefined : `Enter ${whose} full legal name`,
    email: v.email.trim() ? emailProblem(v.email) : `Enter ${whose} email`,
    cc: listProblem(v.cc),
    bcc: listProblem(v.bcc),
  }
  const phones = v.phones.filter((p) => p.number.trim() && !isPhone(p.number))
  if (phones.length)
    errors.phones = Object.fromEntries(phones.map((p) => [p.id, 'Enter a 10-digit phone number']))
  return Object.fromEntries(Object.entries(errors).filter(([, problem]) => problem))
}

/** The answers as they are saved. Leaves out blank phones and answers that no longer apply. */
export function personFromForm(v: PersonForm): NewPerson {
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
    company: v.isBusiness ? v.company.trim() || null : null,
    title: v.isBusiness ? v.title || null : null,
  }
}
