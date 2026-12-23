import ChatOutlined from '@mui/icons-material/ChatOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import { headerButtonSx } from '../../app/headerButton'
import { CountBadge } from '../../components/data'
import { unreadText } from './message'

export interface ChatButtonProps {
  /** The team's messages not read yet. */
  unread: number
  open: boolean
  onClick: (button: HTMLElement) => void
}

/** The top bar's chat button. Opens the chat, and closes it again. */
export function ChatButton({ unread, open, onClick }: ChatButtonProps) {
  return (
    <Tooltip title="Chat">
      <IconButton
        aria-label={`Chat${unreadText(unread)}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => onClick(event.currentTarget)}
        sx={{
          ...headerButtonSx,
          position: 'relative',
          // Phones only have room for it in the profile menu.
          display: { xs: 'none', sm: 'inline-flex' },
          ...(open && { bgcolor: 'st.selected' }),
        }}
      >
        <ChatOutlined />
        {unread > 0 && <CornerBadge count={unread} />}
      </IconButton>
    </Tooltip>
  )
}

/** A small orange count in the corner of a button. */
export const CornerBadge = ({ count }: { count: number }) => (
  <Box component="span" aria-hidden sx={{ position: 'absolute', top: -4, right: -4, display: 'flex' }}>
    <CountBadge count={count} warning small />
  </Box>
)
