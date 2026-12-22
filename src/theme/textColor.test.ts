import { expect, it } from 'vitest'

const files = import.meta.glob<string>('../**/*.tsx', { query: '?raw', import: 'default', eager: true })

/** MUI 9 ignores palette paths here without a warning, so muted text would show in full black. */
it('gives Typography colors it knows, like "textSecondary" and not "text.secondary"', () => {
  const wrong = Object.entries(files).flatMap(([file, code]) =>
    [...code.matchAll(/<Typography\b[^>]*?\scolor="(\w+\.\w+)"/g)].map((m) => `${file}: ${m[1]}`),
  )
  expect(Object.keys(files).length).toBeGreaterThan(100)
  expect(wrong).toEqual([])
})
