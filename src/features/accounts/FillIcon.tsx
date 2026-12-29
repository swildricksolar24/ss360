import CheckCircle from '@mui/icons-material/CheckCircle'
import Contrast from '@mui/icons-material/Contrast'
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked'
import type { SectionFill } from './detailSections'

/** How filled in a part of the account page is: an empty circle, half filled green, or a green check. */
export function FillIcon({ fill }: { fill: SectionFill }) {
  if (fill === 'full') return <CheckCircle fontSize="small" sx={{ color: 'secondary.main' }} />
  if (fill === 'partial') return <Contrast fontSize="small" sx={{ color: 'secondary.main' }} />
  return <RadioButtonUnchecked fontSize="small" sx={{ color: 'text.secondary' }} />
}
