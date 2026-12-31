import { describe, expect, it } from 'vitest'
import { color, type SchemeColors } from './tokens'

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

type Name = keyof SchemeColors
/** What is written on what. */
const pairs: [text: Name[], on: Name[]][] = [
  [
    ['ink', 'soft', 'muted', 'accent'],
    ['bg', 'page', 'rail', 'panel', 'surface', 'raised', 'toolStrip', 'hover'],
  ],
  [
    ['ink', 'soft', 'muted', 'accent'],
    ['selected', 'pill'],
  ],
  [['accent'], ['accentBg']],
  [['warn'], ['surface', 'warnBg']],
  [['error'], ['surface', 'errorBg']],
  [['onPrimary'], ['primary', 'primaryHover']],
  [['onCallToAction'], ['callToAction', 'callToActionHover']],
]

describe.each(['light', 'dark'] as const)('%s colors', (mode) => {
  const c = color[mode]

  it('keep text easy to read (4.5 to 1, WCAG AA)', () => {
    const faint = pairs.flatMap(([text, on]) =>
      text.flatMap((t) =>
        on
          .filter((o) => contrast(c[t], c[o]) < 4.5)
          .map((o) => `${t} on ${o}: ${contrast(c[t], c[o]).toFixed(2)}`),
      ),
    )
    expect(faint).toEqual([])
  })
})

it('puts dark cards above the page and shows their fields', () => {
  const { page, rail, surface, raised, fieldLine } = color.dark
  const steps = [page, rail, surface, raised].map(luminance)
  expect(steps).toEqual([...steps].sort((a, b) => a - b))
  expect(contrast(fieldLine, surface)).toBeGreaterThan(2.5)
})
