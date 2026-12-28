import type { CommissionEntry } from '../../api/types'

/** As on live, back charges and adjustments aren't part of what has been paid. */
export const countsAsPaid = (entry: CommissionEntry) => entry.type === 'Due' || entry.type === 'Advance'
