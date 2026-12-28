import { describe, expect, it } from 'vitest'
import { stepStates } from './stepStates'

describe('stepStates', () => {
  it('marks finished steps done, the first unfinished one current, and the rest upcoming', () => {
    expect(
      stepStates([
        { done: 4, needed: 4 },
        { done: 2, needed: 5 },
        { done: 0, needed: 3 },
      ]),
    ).toEqual(['done', 'current', 'upcoming'])
  })

  it('counts a step with nothing needed as done, and has no current step once all are', () => {
    expect(
      stepStates([
        { done: 0, needed: 0 },
        { done: 3, needed: 3 },
      ]),
    ).toEqual(['done', 'done'])
  })
})
