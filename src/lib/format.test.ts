import { describe, expect, it } from 'vitest'
import { formatCurrency, formatDate, formatNumber } from './format'

describe('format', () => {
  it('formats dates like the live portal, with "--" for none', () => {
    expect(formatDate('2026-10-26T12:00:00')).toBe('Oct 26, 2026')
    expect(formatDate(null)).toBe('--')
  })

  it('formats money and numbers', () => {
    expect(formatCurrency(1234.5)).toBe('$1,234.50')
    expect(formatNumber(144000)).toBe('144,000')
    expect(formatNumber(null)).toBe('--')
  })
})
