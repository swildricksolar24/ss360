import { size } from '../theme'

/** Round 12's header buttons: a 44px bordered square on the page surface. Shared with the helper menu. */
export const headerButtonSx = {
  width: size.control,
  height: size.control,
  border: 1,
  borderColor: 'divider',
  bgcolor: 'background.paper',
  color: 'text.secondary',
  '&:hover': { bgcolor: 'action.hover' },
} as const
