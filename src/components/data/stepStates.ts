export type StepState = 'done' | 'current' | 'upcoming'

/**
 * Each step's state from how many of its tasks are done: done once all it needs are, the first one
 * not done is the current step, and the rest are still to come.
 */
export function stepStates(counts: { done: number; needed: number }[]): StepState[] {
  const finished = counts.map((c) => c.done >= c.needed)
  const current = finished.indexOf(false)
  return finished.map((f, i) => (f ? 'done' : i === current ? 'current' : 'upcoming'))
}
