import { radius, textStyle } from '../theme'

/** A link in one of the left menus. The current one is tinted green. */
export const navItemSx = {
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  borderRadius: `${radius.card}px`,
  ...textStyle.button,
  color: 'st.soft',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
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
