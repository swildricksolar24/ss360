import { createTheme } from '@mui/material/styles'
import { color, fontFamily, radius, shadow, textStyle } from './tokens'

/** MUI theme built only from ST tokens. Primary = Brand Orange, secondary = Brand Green. */
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: color.brandOrange[1000], contrastText: color.gray[1000] },
    secondary: { main: color.brandGreen[1000], contrastText: color.solid.white },
    error: { main: color.systemRed[1000] },
    info: { main: color.systemBlue[1000] },
    text: { primary: color.gray[1000], secondary: color.gray[600], disabled: color.gray[400] },
    divider: color.gray[100],
    background: { default: color.solid[200], paper: color.solid.white },
  },
  shape: { borderRadius: radius.md },
  typography: {
    fontFamily,
    h1: textStyle.heading5Bold,
    h2: textStyle.heading6Semibold,
    h3: textStyle.smallBold,
    body1: textStyle.smallRegular,
    body2: textStyle.tinyRegular,
    subtitle1: textStyle.smallSemibold,
    subtitle2: textStyle.tinySemibold,
    caption: textStyle.tinyRegular,
    overline: { ...textStyle.tinySemibold, letterSpacing: 0.6 },
    button: { ...textStyle.smallSemibold, textTransform: 'none' },
  },
  components: {
    MuiPaper: { styleOverrides: { rounded: { borderRadius: radius.lg } } },
    MuiCard: {
      styleOverrides: {
        root: { border: `1px solid ${color.gray[200]}`, boxShadow: shadow.card },
      },
    },
  },
})
