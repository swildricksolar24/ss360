import type { AccountSource, NewAccount } from '../../api/types'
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
  }
}
