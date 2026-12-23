import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Popover from '@mui/material/Popover'
import { size } from '../../theme'
import { emoji } from './emoji'

export interface EmojiPickerProps {
  /** The button it opens from. Null closes it. */
  anchor: HTMLElement | null
  /** What picking one does, e.g. "Add an emoji". */
  label: string
  onPick: (emoji: string) => void
  onClose: () => void
}

/** A small grid of emoji. */
export function EmojiPicker({ anchor, label, onPick, onClose }: EmojiPickerProps) {
  return (
    <Popover
      open={Boolean(anchor)}
      anchorEl={anchor}
      onClose={onClose}
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      slotProps={{ paper: { role: 'dialog', 'aria-label': label } }}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(6, ${size.control}px)`, p: 1 }}>
        {emoji.map(([character, name], index) => (
          <IconButton
            key={character}
            autoFocus={index === 0}
            aria-label={name}
            title={name}
            onClick={() => {
              onPick(character)
              onClose()
            }}
            sx={{ width: size.control, height: size.control, color: 'text.primary' }}
          >
            {character}
          </IconButton>
        ))}
      </Box>
    </Popover>
  )
}
