/**
 * Design tokens: Round 12 of the Solar Suite 360 design canvas
 * ("merged logo, dark green in dark mode", option A, green tile).
 * Source: https://claude.ai/artifact/1jjdPhJriJt33HQBdsWUwj, page "Round 12", read on 2026-12-21.
 *
 * Never hard-code a color, font, radius or shadow in a component: import from `src/theme`,
 * or use the theme's palette paths (e.g. `st.rail`) so light and dark mode both work.
 */

/** One color scheme. Names follow the canvas's CSS variables (in brackets). */
export interface SchemeColors {
  /** Page background [--bg]. */
  bg: string
  /** Left menu background [--rail]. */
  rail: string
  /** Second-level panel background [--rail2]. */
  panel: string
  /** Cards, inputs and tables [--sf]. */
  surface: string
  /** Main text [--ink]. */
  ink: string
  /** Secondary text: menu items, card details [--soft]. */
  soft: string
  /** Muted text: labels, meta, hints [--mut]. */
  muted: string
  /** Borders and dividers [--line]. */
  line: string
  /** Selected menu item, quiet green tint [--on]. */
  selected: string
  /** Neutral chip and notice background [--pill]. */
  pill: string
  /** Primary button fill [--p]. */
  primary: string
  /** Primary button hover [--phov]. */
  primaryHover: string
  /** Text on the primary button [--pink]. */
  onPrimary: string
  /** Green used for links, selected text and "in progress" chips [--blue]. */
  accent: string
  /** Green chip background [--bbg]. */
  accentBg: string
  /** Green border on hover and on picked items [--bln]. */
  accentLine: string
  /** Orange text for "waiting" and "needs you" [--org]. */
  warn: string
  /** Orange chip background [--obg]. */
  warnBg: string
  /** Orange border [--oln]. */
  warnLine: string
  /** Not in Round 12: red for errors and problem states (see docs/design-decisions.md). */
  error: string
  /** Not in Round 12: red chip background. */
  errorBg: string
  /** Row and button hover [--hov]. */
  hover: string
  /** Focus ring [--acc]. */
  focus: string
  /** Dimmed backdrop behind side panels [--scrim]. */
  scrim: string
  /** "360" in the logo. */
  logo360: string
}

export const color: {
  light: SchemeColors
  dark: SchemeColors
  brand: { green: string; orange: string; cream: string }
} = {
  light: {
    bg: '#f6f6f4',
    rail: '#f6f6f4',
    panel: '#ffffff',
    surface: '#ffffff',
    ink: '#121319',
    soft: '#313b51',
    muted: '#5b6170',
    line: '#e5e3df',
    selected: '#e6eeea',
    pill: '#efeeea',
    primary: '#015030',
    primaryHover: '#013d25',
    onPrimary: '#ffffff',
    accent: '#015030',
    accentBg: '#e6eeea',
    accentLine: '#a9c7b9',
    warn: '#a85200',
    warnBg: '#fdf0e3',
    warnLine: '#f0be8e',
    error: '#b42318',
    errorBg: '#fdecea',
    hover: '#eef4f1',
    focus: '#015030',
    scrim: 'rgba(18, 19, 25, 0.3)',
    logo360: '#d96a00',
  },
  dark: {
    bg: '#0e1210',
    rail: '#0b0e0c',
    panel: '#121714',
    surface: '#18201c',
    ink: '#eef2ef',
    soft: '#c2cbc6',
    muted: '#9aa59f',
    line: '#2a3530',
    selected: '#143426',
    pill: '#1f2c25',
    primary: '#0a5c3a',
    primaryHover: '#0d6a44',
    onPrimary: '#ffffff',
    accent: '#d3e6da',
    accentBg: '#14382a',
    accentLine: '#2b5a43',
    warn: '#ffa552',
    warnBg: '#33230f',
    warnLine: '#7a4a1e',
    error: '#ff8a80',
    errorBg: '#3a1715',
    hover: '#16241d',
    focus: '#eef2ef',
    scrim: 'rgba(0, 0, 0, 0.6)',
    logo360: '#f89839',
  },
  /** Fixed brand colors that don't change with the mode: the logo tile and its sun. */
  brand: { green: '#015030', orange: '#f89839', cream: '#f7f3ea' },
}

/** Body text, buttons and inputs. */
export const fontFamily = '"Inter", "Segoe UI", system-ui, sans-serif'
/** Page titles, section titles and big numbers. */
export const headingFontFamily = '"Montserrat", "Inter", system-ui, sans-serif'

/** Round 12 text styles. Line heights are unitless multipliers unless given in px. */
export const textStyle = {
  /** Page title: "Good afternoon", "Accounts". */
  pageTitle: {
    fontFamily: headingFontFamily,
    fontSize: 28,
    fontWeight: 600,
    lineHeight: '36px',
    letterSpacing: '-0.02em',
  },
  /** Section title: "Needs you", "Proposal". */
  sectionTitle: { fontFamily: headingFontFamily, fontSize: 18, fontWeight: 700, lineHeight: '24px' },
  /** Big number on a count card. */
  number: {
    fontFamily: headingFontFamily,
    fontSize: 28,
    fontWeight: 600,
    lineHeight: '36px',
    letterSpacing: '-0.02em',
  },
  /** Card and row title. */
  itemTitle: { fontSize: 16, fontWeight: 600, lineHeight: '21px' },
  body: { fontSize: 16, fontWeight: 400, lineHeight: 1.45 },
  bodyStrong: { fontSize: 16, fontWeight: 600, lineHeight: 1.45 },
  /** Card details and meta lines. */
  small: { fontSize: 14, fontWeight: 400, lineHeight: '20px' },
  /** Field labels and count-card labels. */
  label: { fontSize: 14, fontWeight: 600, lineHeight: '20px' },
  /** Menu group labels and dl terms. */
  tiny: { fontSize: 13, fontWeight: 500, lineHeight: '17px' },
  chip: { fontSize: 12.5, fontWeight: 600, lineHeight: '20px' },
  button: { fontSize: 14.5, fontWeight: 500, lineHeight: 1.2 },
} as const

/** Corners: cards and panels 10, buttons, inputs and menu items 8, chips round. */
export const radius = { control: 8, card: 10, pill: 999 } as const

/** Round 12 cards are flat (border only); only the slide-in panel casts a shadow. */
export const shadow = { panel: '-16px 0 48px rgba(17, 21, 27, 0.14)' } as const

/** Control sizes from Round 12: 44px touch targets, 48px inputs. */
export const size = { control: 44, controlSmall: 38, input: 48 } as const

export const layout = { topBarHeight: 60, sideNavWidth: 216, sideNavCollapsedWidth: 72 } as const

/** Animation times in ms. `menu` is Round 12's left-menu slide (0.18s). */
export const motion = { menu: 180 } as const
