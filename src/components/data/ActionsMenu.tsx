import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import MoreHoriz from '@mui/icons-material/MoreHoriz'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { useId, useRef, useState, type MouseEvent } from 'react'

export interface MenuAction {
  label: string
  onSelect: () => void
  disabled?: boolean
}

export interface ActionsMenuProps {
  /** On the button, e.g. "More". */
  label: string
  /** For screen readers, when the label alone doesn't say what the actions are for. Starts with the label. */
  fullLabel?: string
  actions: MenuAction[]
  size?: 'small' | 'medium'
  /** Shows only live's three dots, for the end of a table row. The label is for screen readers. */
  dots?: boolean
}

/** A button that opens a list of things to do with one record. */
export function ActionsMenu({ label, fullLabel, actions, size = 'medium', dots }: ActionsMenuProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const chosen = useRef<(() => void) | null>(null)
  const id = useId()
  const button = {
    id: `${id}-button`,
    'aria-haspopup': 'menu',
    'aria-expanded': anchor !== null,
    'aria-controls': anchor ? `${id}-menu` : undefined,
    onClick: (e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget),
  } as const
  return (
    <>
      {dots ? (
        <IconButton {...button} size="small" aria-label={fullLabel ?? label}>
          <MoreHoriz fontSize="small" />
        </IconButton>
      ) : (
        <Button
          {...button}
          size={size}
          variant="outlined"
          endIcon={<KeyboardArrowDownIcon />}
          aria-label={fullLabel}
        >
          {label}
        </Button>
      )}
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
            disabled={a.disabled}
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
