import type { SxProps, Theme } from '@mui/material/styles'

/** One entry of an `sx` array: a style object or a function of the theme. */
export type SxPart = Exclude<SxProps<Theme>, readonly unknown[]>

/**
 * How many columns of a FieldGrid a field takes. 1 is the default; 2 spans two columns from
 * the `sm` breakpoint up (use it only in grids with 2 or more columns); 'full' spans the row.
 * On phones every field is full width anyway, because the grid has one column.
 */
export type FieldSpan = 1 | 2 | 'full'

export function spanSx(span: FieldSpan = 1): SxPart {
  if (span === 'full') return { gridColumn: '1 / -1' }
  if (span === 2) return { gridColumn: { xs: '1 / -1', sm: 'span 2' } }
  return {}
}

/** Required fields get MUI's asterisk; this colors it System Red, the same on every field. */
export const requiredMarkSx: SxPart = {
  '& .MuiFormLabel-asterisk': { color: 'error.main' },
}

/** Group legends (radio cards, checkbox groups, attachments) look like field labels. */
export const legendSx: SxPart = {
  typography: 'subtitle2',
  color: 'text.primary',
  mb: 1,
  '&.Mui-focused': { color: 'text.primary' },
  '&.Mui-error': { color: 'error.main' },
}

/** One visible focus ring for custom controls (cards, dropzone, action buttons). */
export function focusRing(theme: Theme) {
  return { outline: `2px solid ${(theme.vars ?? theme).palette.secondary.main}`, outlineOffset: 2 }
}

/** Hides an element visually but keeps it for keyboards and screen readers. */
export const visuallyHiddenSx: SxPart = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  p: 0,
  m: '-1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
}
