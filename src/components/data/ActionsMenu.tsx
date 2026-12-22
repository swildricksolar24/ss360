import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import Button from '@mui/material/Button'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { useId, useRef, useState } from 'react'

export interface ActionsMenuProps {
  /** On the button, e.g. "More". */
  label: string
  /** For screen readers, when the label alone doesn't say what the actions are for. Starts with the label. */
  fullLabel?: string
  actions: { label: string; onSelect: () => void }[]
  size?: 'small' | 'medium'
}

/** A button that opens a list of things to do with one record. */
export function ActionsMenu({ label, fullLabel, actions, size = 'medium' }: ActionsMenuProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const chosen = useRef<(() => void) | null>(null)
  const id = useId()
  return (
    <>
      <Button
        id={`${id}-button`}
        size={size}
        variant="outlined"
        endIcon={<KeyboardArrowDownIcon />}
        aria-label={fullLabel}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        aria-controls={anchor ? `${id}-menu` : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        {label}
      </Button>
      <Menu
        id={`${id}-menu`}
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
        slotProps={{
          list: { 'aria-labelledby': `${id}-button` },
          // Runs once focus is back on the button, so a window the action opens returns focus there too.
          transition: {
            onExited: () => {
              chosen.current?.()
              chosen.current = null
            },
          },
        }}
      >
        {actions.map((a) => (
          <MenuItem
            key={a.label}
            onClick={() => {
              chosen.current = a.onSelect
              setAnchor(null)
            }}
          >
            {a.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
