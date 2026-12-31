import { createTheme, type Theme } from '@mui/material/styles'
import {
  color,
  fontFamily,
  fontSize,
  fontWeight,
  layout,
  motion,
  radius,
  size,
  textStyle,
  touch,
  type SchemeColors,
} from './tokens'

declare module '@mui/material/styles' {
  interface Palette {
    /** Every Round 12 color for the current mode, e.g. `bgcolor: 'st.rail'` in sx. */
    st: SchemeColors
  }
  interface PaletteOptions {
    st?: SchemeColors
  }
}

const palette = (c: SchemeColors, mode: 'light' | 'dark') => ({
  primary: { main: c.primary, dark: c.primaryHover, contrastText: c.onPrimary },
  // The Round 12 green for text, links and selected states. In dark mode it's a pale green.
  secondary: { main: c.accent, contrastText: mode === 'light' ? c.onPrimary : c.bg },
  info: { main: c.accent, contrastText: mode === 'light' ? c.onPrimary : c.bg },
  success: { main: c.accent, contrastText: mode === 'light' ? c.onPrimary : c.bg },
  warning: { main: c.warn },
  error: { main: c.error },
  text: { primary: c.ink, secondary: c.muted },
  divider: c.line,
  background: { default: c.bg, paper: c.surface },
  action: { hover: c.hover, selected: c.selected, disabled: c.disabled },
  st: c,
})

const st = (theme: Theme) => theme.vars!.palette.st

/**
 * MUI theme built from the Round 12 tokens, with light and dark color schemes. The scheme is
 * chosen with `useColorScheme()` (see src/app/ColorModeToggle.tsx) and stored in localStorage.
 */
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: { palette: palette(color.light, 'light') },
    dark: { palette: palette(color.dark, 'dark') },
  },
  shape: { borderRadius: radius.control },
  typography: {
    fontFamily,
    fontWeightBold: fontWeight.semibold,
    h1: textStyle.pageTitle,
    h2: textStyle.sectionTitle,
    h3: textStyle.itemTitle,
    h4: textStyle.itemTitle,
    body1: textStyle.body,
    body2: textStyle.small,
    subtitle1: textStyle.bodyStrong,
    subtitle2: textStyle.label,
    caption: textStyle.tiny,
    overline: { ...textStyle.tiny, fontWeight: 600, textTransform: 'none' },
    button: { ...textStyle.button, textTransform: 'none' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // Digits all have the same width, so numbers, dates and money line up from row to row.
        body: { fontVariantNumeric: 'tabular-nums' },
        // Browsers don't pass the font or that on to these by themselves.
        'button, input, select, textarea': { fontFamily: 'inherit', fontVariantNumeric: 'inherit' },
        'b, strong': { fontWeight: fontWeight.semibold },
      },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-focusVisible': { outline: `3px solid ${st(theme).focus}`, outlineOffset: 2 },
        }),
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: size.control,
          padding: '0 14px',
          borderRadius: radius.control,
          whiteSpace: 'nowrap',
          [touch]: { minHeight: size.touchControl },
          '&.MuiButton-sizeSmall': {
            minHeight: size.controlSmall,
            [touch]: { minHeight: size.touchControlSmall },
            padding: '0 12px',
            fontSize: fontSize.small,
          },
          // The button green is too dark to read as text on a dark card.
          '&.MuiButton-text.MuiButton-colorPrimary': { color: st(theme).accent },
        }),
        // Round 12 has one quiet secondary button: white, gray border, green border on hover.
        outlined: ({ theme }) => ({
          color: st(theme).ink,
          borderColor: st(theme).fieldLine,
          backgroundColor: st(theme).surface,
          '&:hover': { backgroundColor: st(theme).hover, borderColor: st(theme).accentLine },
        }),
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: radius.control,
          '&.MuiIconButton-colorPrimary': { color: st(theme).accent },
        }),
      },
    },
    MuiSvgIcon: {
      styleOverrides: {
        fontSizeSmall: { fontSize: size.iconSmall },
        fontSizeMedium: { fontSize: size.icon },
        root: ({ theme }) => ({ '&.MuiSvgIcon-colorPrimary': { color: st(theme).accent } }),
      },
    },
    // MUI's own focus color is the button green, which is too dark to read on a dark card.
    MuiFormLabel: {
      styleOverrides: {
        root: ({ theme }) => ({ '&.Mui-focused:not(.Mui-error)': { color: st(theme).accent } }),
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: radius.control,
          backgroundColor: st(theme).surface,
          // The text box inside has its own padding, the same as one-line fields.
          '&.MuiInputBase-multiline': { padding: 0 },
          '& .MuiOutlinedInput-notchedOutline': { borderColor: st(theme).fieldLine },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: st(theme).accentLine },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: st(theme).accent, borderWidth: 1 },
        }),
        input: {
          padding: '8px 12px',
          fontSize: fontSize.small,
          [touch]: { fontSize: fontSize.section },
          '&.MuiInputBase-inputSizeSmall': { paddingTop: 6, paddingBottom: 6 },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        // Without the white veil MUI puts over raised cards in dark mode, which turned them gray.
        root: { backgroundImage: 'none' },
        rounded: { borderRadius: radius.card },
      },
    },
    // Menus and select lists too.
    MuiPopover: {
      styleOverrides: { paper: ({ theme }) => ({ backgroundColor: st(theme).raised }) },
    },
    MuiAutocomplete: {
      styleOverrides: { paper: ({ theme }) => ({ backgroundColor: st(theme).raised }) },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({ border: `1px solid ${st(theme).line}`, boxShadow: 'none' }),
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({ borderBottomColor: st(theme).line }),
        head: ({ theme }) => ({ ...textStyle.tiny, fontWeight: 600, color: st(theme).muted }),
        body: {
          ...textStyle.small,
          // A narrow table has smaller text, so more fits without wrapping. Its box has to be a container.
          [`@container (max-width: ${layout.tableRoomy - 1}px)`]: {
            ...textStyle.tiny,
            fontWeight: fontWeight.regular,
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        // Checked rows. Lighter than `selected`, which would hide the pale green status chips.
        root: ({ theme }) => ({
          '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: st(theme).hover },
        }),
      },
    },
    MuiTableSortLabel: {
      styleOverrides: {
        root: {
          transition: `color ${motion.filter}ms ease`,
          '& .MuiTableSortLabel-icon': {
            transition: `opacity ${motion.filter}ms ease, transform ${motion.filter}ms ease`,
          },
          '@media (prefers-reduced-motion: reduce)': {
            '&, & .MuiTableSortLabel-icon': { transition: 'none' },
          },
        },
      },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&:not(.MuiBackdrop-invisible)': { backgroundColor: st(theme).scrim },
        }),
      },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { ...textStyle.sectionTitle, padding: '12px 16px 8px' } },
    },
    MuiDialogContent: {
      styleOverrides: { root: { padding: '12px 16px' } },
    },
    MuiDialogActions: {
      styleOverrides: { root: { padding: '8px 16px 12px' } },
    },
    MuiTabs: {
      defaultProps: { textColor: 'secondary', indicatorColor: 'secondary' },
      styleOverrides: { root: { minHeight: size.control } },
    },
    MuiTab: {
      styleOverrides: {
        root: ({ theme }) => ({
          ...textStyle.label,
          minHeight: size.control,
          padding: '6px 12px',
          textTransform: 'none',
          color: st(theme).soft,
        }),
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          ...textStyle.button,
          padding: '6px 12px',
          '&.MuiToggleButton-sizeSmall': { padding: '4px 10px' },
          textTransform: 'none',
          color: st(theme).soft,
          borderColor: st(theme).line,
          backgroundColor: st(theme).surface,
          '&.Mui-selected, &.Mui-selected:hover': {
            backgroundColor: st(theme).selected,
            color: st(theme).ink,
            fontWeight: 600,
          },
        }),
      },
    },
    MuiChip: {
      styleOverrides: { root: { borderRadius: radius.pill, ...textStyle.chip } },
    },
    MuiCheckbox: {
      defaultProps: { color: 'secondary' },
      styleOverrides: {
        root: ({ theme }) => ({
          '&:not(.Mui-checked)': { color: st(theme).muted },
        }),
      },
    },
    MuiLink: {
      defaultProps: { color: 'secondary' },
    },
    // The button green is too dark for these on a dark card. In light mode both greens are the same.
    MuiSwitch: {
      defaultProps: { color: 'secondary' },
    },
    MuiRadio: {
      defaultProps: { color: 'secondary' },
    },
    MuiStepIcon: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-active, &.Mui-completed': { color: theme.vars!.palette.secondary.main },
          '&.Mui-active .MuiStepIcon-text': { fill: theme.vars!.palette.secondary.contrastText },
        }),
      },
    },
    MuiCircularProgress: {
      defaultProps: { color: 'secondary' },
    },
  },
})
