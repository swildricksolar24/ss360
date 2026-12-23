import type { SupportContact } from '../../api/types'

/** The live portal's four teams, with made-up phone numbers and emails. */
export const supportContacts: SupportContact[] = [
  {
    team: 'Portal Support',
    phones: ['(480) 555-0110'],
    email: 'portal.support@example.com',
    takesMeetings: true,
  },
  { team: 'Project Support', phones: ['(480) 555-0111'], email: 'project.support@example.com' },
  {
    team: 'Customer Support',
    phones: ['(480) 555-0112', '(602) 555-0112'],
    email: 'customer.support@example.com',
  },
  { team: 'Payments / Financing', phones: ['(480) 555-0113'], email: 'financing@example.com' },
]
