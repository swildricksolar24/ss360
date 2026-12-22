import { isPhone } from '../../lib/phone'
import type { Registration } from '../../api/types'
import { emailProblem } from './authRules'

export const emptyRegistration: Registration = {
  companyName: '',
  dba: '',
  address: '',
  unit: '',
  city: '',
  state: '',
  zip: '',
  ein: '',
  registrationState: '',
  website: '',
  heardFrom: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  comments: '',
}

export type RegistrationField = keyof Registration
export type RegistrationErrors = Partial<Record<RegistrationField, string>>

/** The live form's "How did you hear about us?" options. */
export const heardFromOptions = ['Account Manager', 'Internet', 'Other', 'Referral', 'Social Media']

/** The live form's length limits. */
export const maxLength = {
  dba: 50,
  unit: 10,
  city: 30,
  zip: 10,
  ein: 30,
  website: 100,
  firstName: 50,
  lastName: 30,
  phone: 14,
  comments: 250,
} satisfies Partial<Record<RegistrationField, number>>

const digits = (text: string) => text.replace(/\D/g, '').length

/**
 * What's wrong with each field, in the order they appear. Required fields match the live form; the
 * ZIP, EIN and phone checks are drafts, since the live form's own messages weren't seen.
 */
export function registrationProblems(r: Registration): RegistrationErrors {
  const blank = (field: RegistrationField) => !r[field].trim()
  const problems: RegistrationErrors = {
    companyName: blank('companyName') ? 'Enter your company name' : undefined,
    address: blank('address') ? 'Enter the street address' : undefined,
    city: blank('city') ? 'Enter the city' : undefined,
    state: blank('state') ? 'Choose a state' : undefined,
    zip: /^\d{5}(-\d{4})?$/.test(r.zip.trim()) ? undefined : 'Enter a 5-digit ZIP code',
    ein: digits(r.ein) === 9 ? undefined : 'Enter the 9-digit EIN, like 12-3456789',
    registrationState: blank('registrationState') ? 'Choose a state' : undefined,
    firstName: blank('firstName') ? 'Enter your first name' : undefined,
    lastName: blank('lastName') ? 'Enter your last name' : undefined,
    email: emailProblem(r.email),
    phone: isPhone(r.phone) ? undefined : 'Enter a 10-digit phone number',
  }
  return Object.fromEntries(Object.entries(problems).filter(([, problem]) => problem))
}
