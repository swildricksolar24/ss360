import type { Theme } from '@mui/material/styles'
import { radius } from '../../theme'

/** A blank map with a faint grid of streets. The prototype has no map service. */
export const mapSx = (theme: Theme) => ({
  border: 1,
  borderColor: 'divider',
  borderRadius: `${radius.card}px`,
  bgcolor: 'background.default',
  backgroundImage: `linear-gradient(${theme.vars!.palette.divider} 1px, transparent 1px), linear-gradient(90deg, ${theme.vars!.palette.divider} 1px, transparent 1px)`,
  backgroundSize: `${theme.spacing(4)} ${theme.spacing(4)}`,
})
