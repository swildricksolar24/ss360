import { radius, size, textStyle, touch } from '../theme'

/** A link in one of the left menus. The current one is tinted green. */
export const navItemSx = {
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  borderRadius: `${radius.control}px`,
  ...textStyle.button,
  color: 'st.soft',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
  [touch]: { '&&': { minHeight: size.touchControl } },
  '& svg': { color: 'st.muted' },
  '&:hover': { bgcolor: 'st.selected' },
  '&.active': { bgcolor: 'st.selected', color: 'text.primary', fontWeight: 600 },
  '&.active svg': { color: 'secondary.main' },
  '&:focus-visible': {
    outline: 3,
    outlineStyle: 'solid',
    outlineColor: 'st.focus',
    outlineOffset: 2,
  },
} as const

/** A round-cornered icon button in the left menu's top and bottom rows. Its name shows in a tooltip. */
export const navIconButtonSx = {
  position: 'relative',
  flexShrink: 0,
  width: size.menuIcon,
  height: size.menuIcon,
  [touch]: { width: size.touchControl, height: size.touchControl },
  borderRadius: `${radius.control}px`,
  color: 'st.muted',
  '&:hover': { bgcolor: 'st.selected', color: 'text.primary' },
  // The page you're on, or a panel that's open.
  '&.active, &[aria-expanded="true"], &[aria-pressed="true"]': {
    bgcolor: 'st.selected',
    color: 'secondary.main',
  },
  '&.Mui-focusVisible, &:focus-visible': {
    outline: 3,
    outlineStyle: 'solid',
    outlineColor: 'st.focus',
    outlineOffset: 2,
  },
} as const
