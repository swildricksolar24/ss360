import { describe, expect, it } from 'vitest'
import { accounts, dashboard, orders, sales } from './dealer'

describe('Dealer sample data', () => {
  it('gives every dashboard card and both order tabs something to show', () => {
    for (const f of ['documentsNotSent', 'readyToSubmit', 'requiresAttention', 'manualAccept'] as const)
      expect(
        dashboard.rows.some((r) => r.filters.includes(f)),
        f,
      ).toBe(true)
    expect(orders.some((o) => o.orderStatus === 'Pending Submission')).toBe(true)
    expect(orders.some((o) => o.orderStatus !== 'Pending Submission')).toBe(true)
    expect(accounts.filter((a) => a.status === 'Inactive').length).toBeGreaterThanOrEqual(5)
    expect(sales.summary.length).toBeGreaterThan(0)
  })

  it('uses only made-up contact details', () => {
    const text = JSON.stringify({ accounts, dashboard, orders, sales })
    expect(text).not.toMatch(/@(?!example\.com)[a-z]+\.[a-z]+/i)
  })
})
