import Paper from '@mui/material/Paper'
import { useId } from 'react'
import { layout } from '../../theme'
import { ChatPanel, type ConversationProps } from './ChatPanel'

export interface SiteChatViewProps extends ConversationProps {
  /** The site's street address. */
  address: string
  phone?: boolean
}

/** A site's own conversation, as a card on the account page. Takes the room that is left on the screen. */
export function SiteChatView({ address, phone, ...room }: SiteChatViewProps) {
  const titleId = useId()
  return (
    <Paper
      component="section"
      aria-labelledby={titleId}
      elevation={0}
      sx={{
        // It grows from this height, however long the conversation is.
        flex: { xs: `1 0 ${layout.chatHeight}px`, md: `1 0 ${layout.siteChatMinHeight}px` },
        height: { xs: layout.chatHeight, md: layout.siteChatMinHeight },
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        border: 1,
        borderColor: 'divider',
        displayPrint: 'none',
      }}
    >
      <ChatPanel {...room} titleId={titleId} aside={address} phone={phone} inPage />
    </Paper>
  )
}
