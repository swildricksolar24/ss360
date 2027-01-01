import type { Theme } from '@mui/material/styles'
import type { SystemStyleObject } from '@mui/system'

/**
 * The brand's orange, for the one step to take now: Generate Plans, then Submit Order (or Submit Again),
 * wherever they are. Nothing else in the app is a solid orange button.
 */
export const callToActionSx: SystemStyleObject<Theme> = {
  '&&:not(.Mui-disabled)': { bgcolor: 'st.callToAction', color: 'st.onCallToAction' },
  '&&:not(.Mui-disabled):hover': { bgcolor: 'st.callToActionHover' },
}
