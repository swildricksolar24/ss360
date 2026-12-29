import type { NewPerson } from '../../api/types'

/** Someone added from Referred By. Saved with the account, under its Referrals. */
export interface NewReferrer {
  name: string
  email: string
  phone: string
}

/** The referrer as a person to save, with the phone as the primary one. */
export const referrerPerson = ({ name, email, phone }: NewReferrer): NewPerson => ({
  name,
  email,
  cc: [],
  bcc: [],
  phones: phone ? [{ type: 'Cell', number: phone, smsOptIn: false, primary: true }] : [],
  company: null,
  title: null,
})
