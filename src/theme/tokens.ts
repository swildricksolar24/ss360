/**
 * ST - Design System tokens (Solar Topps).
 * Source: Figma file "ST - Design System", collection "Colors", text styles and effect styles.
 *
 * Values here were read from the library on 2026-12-21. Phase 1 exports the full set
 * (every step of each ramp); until then only the steps used so far are listed.
 * Never hard-code a color, font or shadow in a component: import from `src/theme`.
 */

/** Base ink used by the alpha-based Gray ramp. */
const ink = '25, 26, 32' // #191a20

export const color = {
  solid: {
    white: '#ffffff',
    200: '#f3f3f3',
    400: '#292a33',
    800: '#121319',
  },
  /** Gray/N = #191a20 at N/1000 opacity. Use for text, borders and dividers. */
  gray: {
    100: `rgba(${ink}, 0.10)`,
    200: `rgba(${ink}, 0.20)`,
    400: `rgba(${ink}, 0.40)`,
    600: `rgba(${ink}, 0.60)`,
    800: `rgba(${ink}, 0.80)`,
    900: `rgba(${ink}, 0.90)`,
    1000: '#191a20',
  },
  brandGreen: {
    100: 'rgba(1, 79, 48, 0.10)',
    200: 'rgba(1, 79, 48, 0.20)',
    1000: '#015030',
  },
  brandOrange: {
    100: 'rgba(247, 152, 57, 0.10)',
    200: 'rgba(247, 152, 57, 0.20)',
    1000: '#f89839',
  },
  brandSlate: {
    100: 'rgba(6, 37, 56, 0.10)',
    1000: '#062538',
  },
  /** Text, lines and fills on dark surfaces: the Brand Slate top bar and dark mode. */
  onDark: {
    text: '#ffffff',
    textSecondary: 'rgba(255, 255, 255, 0.70)',
    textDisabled: 'rgba(255, 255, 255, 0.40)',
    divider: 'rgba(255, 255, 255, 0.30)',
    border: 'rgba(255, 255, 255, 0.12)',
    hover: 'rgba(255, 255, 255, 0.08)',
  },
  /**
   * Not in the ST library: lighter tints so Brand Green and System Blue stay readable on
   * dark-mode surfaces (logged in docs/design-decisions.md). Replace if ST adds dark tokens.
   */
  darkMode: {
    green: '#5fb58a',
    blue: '#5aa9d6',
  },
  systemBlue: { 1000: '#1974a8' },
  systemRed: { 1000: '#c73a3a' },
} as const

export const fontFamily = '"Montserrat", "Segoe UI", system-ui, sans-serif'

/** ST text styles. Line heights are unitless multipliers. */
export const textStyle = {
  heading5Bold: { fontSize: 32, fontWeight: 700, lineHeight: 1.25 },
  heading6Semibold: { fontSize: 24, fontWeight: 600, lineHeight: 1.3 },
  heading6Regular: { fontSize: 24, fontWeight: 400, lineHeight: 1.3 },
  smallRegular: { fontSize: 16, fontWeight: 400, lineHeight: 1.6 },
  smallSemibold: { fontSize: 16, fontWeight: 600, lineHeight: 1.6 },
  smallBold: { fontSize: 16, fontWeight: 700, lineHeight: 1.6 },
  tinyRegular: { fontSize: 12, fontWeight: 400, lineHeight: 1.4 },
  tinySemibold: { fontSize: 12, fontWeight: 600, lineHeight: 1.4 },
  tinySuper: { fontSize: 10, fontWeight: 400, lineHeight: 1.4 },
} as const

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const

/** ST "Drop Shadow" (Cards). Phase 1 confirms the exact values from Figma. */
export const shadow = { card: '0 4px 16px rgba(25, 26, 32, 0.08)' } as const

export const layout = { topBarHeight: 64, sideNavWidth: 96 } as const
