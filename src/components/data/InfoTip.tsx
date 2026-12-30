import InfoOutlined from '@mui/icons-material/InfoOutlined'
import Box from '@mui/material/Box'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import { useState, type ReactNode } from 'react'

export interface InfoTipProps {
  /** For screen readers, e.g. "About Critter guard". */
  label: string
  children: ReactNode
}

/** An info icon that explains the thing beside it: on hover, on keyboard focus, or held open by a click. */
export function InfoTip({ label, children }: InfoTipProps) {
  const [hovered, setHovered] = useState(false)
  // A click keeps it open, for touch screens and for reading at leisure; a click elsewhere closes it.
  const [pinned, setPinned] = useState(false)
  return (
    <ClickAwayListener onClickAway={() => setPinned(false)}>
      <Box component="span" sx={{ display: 'inline-flex', verticalAlign: 'middle' }}>
        <Tooltip
          open={hovered || pinned}
          onOpen={() => setHovered(true)}
          onClose={() => setHovered(false)}
          describeChild
          placement="top"
          title={children}
        >
          <IconButton
            size="small"
            aria-label={label}
            aria-pressed={pinned}
            onClick={() => setPinned((p) => !p)}
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || !pinned) return
              // Closes only the note, not the window it's in.
              event.stopPropagation()
              setPinned(false)
            }}
            sx={{ p: 0.25, color: pinned ? 'st.accent' : 'text.secondary' }}
          >
            <InfoOutlined fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </ClickAwayListener>
  )
}
