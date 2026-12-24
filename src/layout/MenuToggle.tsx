import KeyboardDoubleArrowLeft from '@mui/icons-material/KeyboardDoubleArrowLeft'
import KeyboardDoubleArrowRight from '@mui/icons-material/KeyboardDoubleArrowRight'
import { MenuTool } from './MenuTool'

export interface MenuToggleProps {
  /** What it opens and minimizes, e.g. "menu" or "account menu". */
  name: string
  folded: boolean
  /** The key that does the same. */
  shortcut: string
  onToggle: () => void
}

/** The button at the bottom of a menu that shrinks it to icons, and opens it again. */
export function MenuToggle({ name, folded, shortcut, onToggle }: MenuToggleProps) {
  const label = `${folded ? 'Expand' : 'Minimize'} ${name}`
  const Icon = folded ? KeyboardDoubleArrowRight : KeyboardDoubleArrowLeft
  return (
    <MenuTool
      label={label}
      hint={`${label} (${shortcut})`}
      aria-expanded={!folded}
      aria-keyshortcuts={shortcut}
      onClick={onToggle}
    >
      <Icon fontSize="small" />
    </MenuTool>
  )
}
