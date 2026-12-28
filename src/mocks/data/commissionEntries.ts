import type { Commission, CommissionEntry } from '../../api/types'

/**
 * The entries behind a commission, made up to match it: a half for each milestone paid, and anything
 * taken back or corrected since. `n` only varies them; `paidOn` is when each half was paid.
 */
export function entriesFor(
  commission: Commission,
  n: number,
  paidOn: string[],
  backCharge = 0,
): CommissionEntry[] {
  const { agreementNumber, proposalNumber, accountNumber, name, accountRep, netCommission } = commission
  const entry = (id: string, rest: Omit<CommissionEntry, keyof typeof about>): CommissionEntry => ({
    ...about,
    ...rest,
    id: `E${n}-${id}`,
  })
  const about = { id: '', agreementNumber, proposalNumber, accountNumber, name, accountRep }
  const entries = paidOn.map((postedOn, half) =>
    entry(half === 0 ? '2' : '3', {
      type: half === 0 && n % 5 === 1 ? 'Advance' : 'Due',
      amount: netCommission / 2,
      appliedTo: half === 0 ? 'M1' : 'M2',
      category: 'COS',
      method: n % 4 === 3 ? 'Check' : 'ACH',
      postedOn,
      notes: '',
    }),
  )
  if (backCharge)
    entries.push(
      entry('4', {
        type: 'Back Charge',
        amount: backCharge,
        appliedTo: 'M1',
        category: 'COS',
        method: 'Account',
        postedOn: paidOn[0] ?? commission.approvedOn,
        notes: 'Permit was resubmitted.',
      }),
    )
  // The only kind that can be below zero.
  if (paidOn.length === 2 && n % 7 === 4)
    entries.push(
      entry('5', {
        type: 'Adjustment',
        amount: n % 2 ? -50 : 75,
        appliedTo: 'M2',
        category: 'Markup',
        method: null,
        postedOn: paidOn[1],
        notes: 'Corrected after the final invoice.',
      }),
    )
  return entries
}
