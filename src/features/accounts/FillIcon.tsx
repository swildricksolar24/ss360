import CheckCircle from '@mui/icons-material/CheckCircle'
import Contrast from '@mui/icons-material/Contrast'
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked'
import type { SectionFill } from './detailSections'

/**
 * How filled in a part of the account page is: an empty circle, half filled green, or a green check.
 * Its colour wins over a menu's own icon colour. `size`: in px, for the corner of a folded menu's icon.
 */
export function FillIcon({ fill, size }: { fill: SectionFill; size?: number }) {
  const sx = {
    '&&': { color: fill === 'empty' ? 'text.secondary' : 'secondary.main' },
    ...(size && { fontSize: size }),
  }
  if (fill === 'full') return <CheckCircle fontSize="small" sx={sx} />
  if (fill === 'partial') return <Contrast fontSize="small" sx={sx} />
  return <RadioButtonUnchecked fontSize="small" sx={sx} />
}
