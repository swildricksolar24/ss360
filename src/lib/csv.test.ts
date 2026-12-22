import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'

describe('toCsv', () => {
  it('writes a heading row and quotes commas, quotes and line breaks', () => {
    expect(toCsv(['Name', 'Note'], [['Lee, Sam', 'Said "yes"\nthen left']])).toBe(
      'Name,Note\r\n"Lee, Sam","Said ""yes""\nthen left"\r\n',
    )
  })

  it('leaves empty values blank and numbers as they are', () => {
    expect(toCsv(['A', 'B', 'C'], [[null, -1500.5, '-20']])).toBe('A,B,C\r\n,-1500.5,-20\r\n')
  })

  it('stops text that looks like a formula from running in a spreadsheet', () => {
    expect(toCsv(['A'], [['=1+1'], ['+1 (602)'], ['-cmd'], ['@sum']])).toBe(
      "A\r\n'=1+1\r\n'+1 (602)\r\n'-cmd\r\n'@sum\r\n",
    )
  })
})
