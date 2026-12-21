import Box from '@mui/material/Box'
import { keyframes, type Theme } from '@mui/material/styles'
import { type CSSProperties, useEffect, useId, useState } from 'react'

/** Drawing units. The sun sits just off the bottom-left corner. */
const width = 1200
const height = 800
const sun = { x: -40, y: height + 40 }
/** How far from the sun the lines take to fade from full green to nothing. */
const fadeRadius = 1500

const rayCount = 18
/** Rays fan from just left of straight up to just below flat right: across the whole screen. */
const rayStart = 160
const rayLength = 1700
const rays = Array.from({ length: rayCount }, (_, i) => {
  const angle = ((-4 + (98 * i) / (rayCount - 1)) * Math.PI) / 180
  const from = rayStart
  return {
    angle,
    from,
    x1: sun.x + Math.sin(angle) * from,
    y1: sun.y - Math.cos(angle) * from,
    x2: sun.x + Math.sin(angle) * rayLength,
    y2: sun.y - Math.cos(angle) * rayLength,
  }
})

/** Quarter circles around the sun, from straight up round to the right, spreading apart. */
const rings = [260, 420, 640, 920]
const ring = (r: number) => `M ${sun.x} ${sun.y - r} A ${r} ${r} 0 0 1 ${sun.x + r} ${sun.y}`

/** How far along a ray, out from the sun, it leaves the drawing (its right or top edge). */
function rayExit(angle: number, from: number, to: number) {
  const right = Math.sin(angle) > 0 ? (width - sun.x) / Math.sin(angle) : Infinity
  const top = Math.cos(angle) > 0 ? sun.y / Math.cos(angle) : Infinity
  return Math.max(from, Math.min(to, right, top))
}

/** The part of a ring (as angles from straight up) that falls inside the drawing. */
function ringSpan(r: number) {
  const start = Math.max(Math.acos(Math.min(1, sun.y / r)), Math.asin(Math.min(1, -sun.x / r)))
  const end = Math.acos(Math.min(1, (sun.y - height) / r))
  return { start, end }
}
const onRing = (r: number, angle: number) => `${sun.x + r * Math.sin(angle)} ${sun.y - r * Math.cos(angle)}`

/** Tracers move at one steady pace, in drawing units a second, so long lines take longer. */
const speed = 110

/**
 * Every line as a path a tracer can run along, from where it comes into view to where it
 * leaves, so a tracer travels the whole visible length: rays outward from the corner, rings
 * from the top round to the bottom.
 */
const tracks = [
  ...rays.map(({ angle, from }) => {
    const end = rayExit(angle, from, rayLength)
    const d = `M ${onRing(from, angle)} L ${onRing(end, angle)}`
    return { d, units: end - from, seconds: (end - from) / speed }
  }),
  ...rings.map((r) => {
    const { start, end } = ringSpan(r)
    const d = `M ${onRing(r, start)} A ${r} ${r} 0 0 1 ${onRing(r, end)}`
    const units = r * (end - start)
    return { d, units, seconds: Math.max(4, units / speed) }
  }),
]

/**
 * The tracer: a soft dash with rounded ends and a faint glow, which runs the full length of its
 * line at a steady pace and the same soft strength the whole way, with no fade. It slides in
 * from the corner end and out past the far end.
 */
/**
 * Sizes on screen, in px: 300–500px long (never longer than its line) and always 2px thick.
 * Each tracer picks a random length in that range at setting off, halfway and arriving, and
 * eases between them as it goes.
 */
const tracerSize = { shortest: 300, longest: 500, thinnest: 2, thickest: 2 }
const between = (low: number, high: number) => low + Math.random() * (high - low)
/** The tracer stays soft: it is a tenth of full strength. */
const tracerOpacity = 0.1
/** The glow is this many times wider than the core, and fainter. */
const glowWidth = 2.75

/**
 * Lengths here are fractions of the line (pathLength 1). The sizes come from each tracer's own
 * custom properties: --l0/--l1/--l2 dash lengths, --w0/--w1/--w2 core widths, --o0/--o1/--o2
 * offsets (worked out so the front tip moves along the line at one steady pace while the dash
 * grows and shrinks behind it), --gap (longer than the line, so only one dash shows)
 * and --k (1 for the core, wider for the glow).
 */
const run = keyframes`
  0%   { stroke-dashoffset: var(--o0); stroke-dasharray: var(--l0) var(--gap); stroke-width: calc(var(--w0) * var(--k)); }
  50%  { stroke-dashoffset: var(--o1); stroke-dasharray: var(--l1) var(--gap); stroke-width: calc(var(--w1) * var(--k)); }
  100% { stroke-dashoffset: var(--o2); stroke-dasharray: var(--l2) var(--gap); stroke-width: calc(var(--w2) * var(--k)); }
`

/** A new pair of tracers sets off every 3 to 6 seconds, at random. Runs are slow, so pairs can overlap. */
const pause = () => 3000 + Math.random() * 3000

const prefersStill = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true

/** A tracer's sizes on screen, in px, at the start, middle and end of its run. */
type Tracer = { track: number; run: number; lengths: number[]; widths: number[] }

/** How many screen px one drawing unit covers right now (the drawing stretches to cover the screen). */
const pxPerUnit = () => Math.max(window.innerWidth / width, window.innerHeight / height)

/** How many tracers set off together. */
const perLaunch = 2
/** Never more than this many tracers on screen at once. */
const mostAtOnce = 3

/** Sends green tracers in pairs along random lines. Nothing for reduced motion. */
function useTracers() {
  const [tracers, setTracers] = useState<Tracer[]>([])
  useEffect(() => {
    if (prefersStill()) return
    const timers = new Set<number>()
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        fn()
      }, ms)
      timers.add(id)
    }
    let count = 0
    const launch = () => {
      // Pick different lines that no tracer is on right now.
      setTracers((now) => {
        const busy = new Set(now.map((t) => t.track))
        const free = tracks.map((_, i) => i).filter((i) => !busy.has(i))
        const fresh: Tracer[] = []
        const room = Math.min(perLaunch, mostAtOnce - now.length)
        while (fresh.length < room && free.length > 0) {
          const [track] = free.splice(Math.floor(Math.random() * free.length), 1)
          const tracer = {
            track,
            run: ++count,
            lengths: [0, 1, 2].map(() => between(tracerSize.shortest, tracerSize.longest)),
            widths: [0, 1, 2].map(() => between(tracerSize.thinnest, tracerSize.thickest)),
          }
          // Take it away once its run is over.
          later(
            () => setTracers((all) => all.filter((t) => t.run !== tracer.run)),
            tracks[track].seconds * 1000,
          )
          fresh.push(tracer)
        }
        return [...now, ...fresh]
      })
      later(launch, pause())
    }
    later(launch, 600)
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [])
  return tracers
}

const line = { strokeWidth: 0.5, vectorEffect: 'non-scaling-stroke', fill: 'none' } as const

/**
 * Still background for the sign-in screen: a sunrise from the bottom-left corner, echoing the
 * sun in the logo. Fine rays fan across the screen with quarter-rings around the corner, in
 * Round 12's green accent line color, so it follows light and dark mode. Every line fades from
 * full green at the corner to 0% opacity as it reaches across the screen. Every few seconds two
 * short, soft green tracers set off together along lines picked at random (not for reduced motion).
 * Decorative only (hidden from screen readers).
 */
export function LoginBackdrop() {
  const fade = useId()
  const tracers = useTracers()
  const stroke = `url(#${fade})`
  return (
    <Box
      component="svg"
      aria-hidden
      focusable="false"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMinYMax slice"
      sx={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        color: 'st.accentLine',
      }}
    >
      <defs>
        <radialGradient id={fade} gradientUnits="userSpaceOnUse" cx={sun.x} cy={sun.y} r={fadeRadius}>
          <stop offset="0" stopColor="currentColor" stopOpacity={1} />
          <stop offset="1" stopColor="currentColor" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g opacity={0.7}>
        {rays.map((r, i) => (
          <line
            key={i}
            x1={r.x1}
            y1={r.y1}
            x2={r.x2}
            y2={r.y2}
            strokeLinecap="round"
            stroke={stroke}
            {...line}
          />
        ))}
      </g>
      <g opacity={0.65}>
        {rings.map((r) => (
          <path key={r} d={ring(r)} stroke={stroke} strokeLinecap="round" {...line} />
        ))}
      </g>
      {tracers.map((tracer) => {
        const { d, units, seconds } = tracks[tracer.track]
        // Screen px to fractions of this line; a dash is never longer than the line itself.
        const onScreen = units * pxPerUnit()
        const lengths = tracer.lengths.map((px) => Math.min(px, onScreen) / onScreen)
        const longest = Math.max(...lengths)
        const sizes = {
          '--l0': lengths[0],
          '--l1': lengths[1],
          '--l2': lengths[2],
          '--w0': `${tracer.widths[0]}px`,
          '--w1': `${tracer.widths[1]}px`,
          '--w2': `${tracer.widths[2]}px`,
          // The front tip runs from the start of the line to past its end (by the longest dash,
          // so the tail clears the end too), at one steady pace. A dash's offset is its length
          // minus where its front tip is.
          '--o0': lengths[0],
          '--o1': lengths[1] - (1 + longest) / 2,
          '--o2': lengths[2] - (1 + longest),
          '--gap': 1 + longest,
        } as CSSProperties
        const dash = {
          fill: 'none',
          stroke: (t: Theme) => t.vars!.palette.st.primary,
          strokeLinecap: 'round',
          vectorEffect: 'non-scaling-stroke',
          animation: `${run} ${seconds}s linear forwards`,
        } as const
        // A faint wide glow under a thin core, so the rounded ends show.
        return (
          <g key={tracer.run} opacity={tracerOpacity} style={sizes}>
            <Box component="path" d={d} pathLength={1} sx={{ ...dash, '--k': glowWidth }} opacity={0.35} />
            <Box component="path" d={d} pathLength={1} sx={{ ...dash, '--k': 1 }} />
          </g>
        )
      })}
    </Box>
  )
}
