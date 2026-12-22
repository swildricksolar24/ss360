import type { Registration } from '../../api/types'

/** The one reset link the fake API accepts. Any other counts as expired. */
export const sampleResetToken = 'sample-reset-link'

/** A made-up application, for stories and tests. */
export const sampleRegistration: Registration = {
  companyName: 'Sample Solar Co.',
  dba: '',
  address: '100 Example Street',
  unit: 'Suite 5',
  city: 'Phoenix',
  state: 'Arizona',
  zip: '85000',
  ein: '00-0000000',
  registrationState: 'Arizona',
  website: 'https://example.com',
  heardFrom: 'Referral',
  firstName: 'Dana',
  lastName: 'Dealer',
  email: 'dana.dealer@example.com',
  phone: '(602) 555-0100',
  comments: '',
}
