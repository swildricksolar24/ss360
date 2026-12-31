import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { PageHeader } from '../../components/data'
import { layout } from '../../theme'
import { ChatPeople, type ChatPeopleProps } from './ChatPeople'

export interface ChatPageViewProps extends ChatPeopleProps {
  /** The open conversation or message to several people, when there is one. */
  conversation?: ReactNode
  /** Shows either the people or the conversation, not both. */
  phone?: boolean
}

/** The office's Chat page, as on live: the people on the left, the conversation on the right. */
export function ChatPageView({ conversation, phone = false, ...people }: ChatPageViewProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minHeight: '100%' }}>
      <PageHeader title="Chat" />
      <Paper
        elevation={0}
        sx={{
          flex: `1 0 ${layout.chatHeight}px`,
          height: layout.chatHeight,
          display: 'flex',
          minWidth: 0,
          overflow: 'hidden',
          border: 1,
          borderColor: 'divider',
        }}
      >
        {!(phone && conversation) && (
          <Box
            component="section"
            aria-label="People"
            sx={{
              flex: phone ? 1 : 'none',
              width: phone ? undefined : { xs: layout.chatPeopleWidth - 60, lg: layout.chatPeopleWidth },
              minWidth: 0,
              display: 'flex',
              borderRight: phone ? 0 : 1,
              borderColor: 'divider',
            }}
          >
            <ChatPeople {...people} />
          </Box>
        )}
        {(conversation || !phone) && (
          <Box
            component="section"
            aria-label="Conversation"
            sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}
          >
            {conversation ?? (
              <Typography color="textSecondary" sx={{ m: 'auto', p: 3, textAlign: 'center' }}>
                Pick someone on the left to see your conversation.
              </Typography>
            )}
          </Box>
        )}
      </Paper>
    </Box>
  )
}
