import AddReactionOutlined from '@mui/icons-material/AddReactionOutlined'
import MoreHoriz from '@mui/icons-material/MoreHoriz'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { Chat, ChatMember } from '../../api/types'
import { formatDateTime } from '../../lib/format'
import { initials } from '../../lib/initials'
import { layout, radius, textStyle } from '../../theme'
import { ChatFileView } from './ChatFiles'
import { summary, type ShownMessage } from './message'
import { emoji } from './emoji'
import { EmojiPicker } from './EmojiPicker'
import { MessageText } from './MessageText'

/** What can be done with a message. */
export interface MessageActions {
  onReact: (id: string, emoji: string) => void
  onReply: (message: ShownMessage) => void
  onEdit: (message: ShownMessage) => void
  onCopy: (message: ShownMessage) => void
  onMarkUnread: (message: ShownMessage) => void
  onInfo: (message: ShownMessage) => void
  onDelete: (message: ShownMessage) => void
  /** Sends one again that didn't get through. */
  onRetry: (id: string) => void
  /** Gives up on one that didn't get through. */
  onDiscard: (id: string) => void
  onGoTo: (id: string) => void
  onNavigate: () => void
}

export interface ChatMessageItemProps extends MessageActions {
  message: ShownMessage
  chat: Chat
  /** Shows who sent it and when. */
  header: boolean
  /** The signed-in person's latest message says whether it was seen. */
  latest: boolean
}

export function PersonAvatar({ member }: { member: ChatMember }) {
  return (
    <Avatar
      aria-hidden
      sx={{
        ...textStyle.badge,
        width: 28,
        height: 28,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
      }}
    >
      {initials(member.name)}
    </Avatar>
  )
}

export function ChatMessageItem(props: ChatMessageItemProps) {
  const { message, chat, header, latest } = props
  const [reacting, setReacting] = useState<HTMLElement | null>(null)
  const [menu, setMenu] = useState<HTMLElement | null>(null)
  const mine = message.from === chat.me
  const memberOf = (id: string) => chat.members.find((m) => m.id === id)
  const sender = memberOf(message.from)
  const name = sender?.name ?? 'Former member'
  const answered = message.replyTo ? chat.messages.find((m) => m.id === message.replyTo) : undefined
  const time = `${formatDateTime(message.sentAt)}${message.edited ? ' (Edited)' : ''}`

  const choice = (label: string, action: () => void) => (
    <MenuItem
      onClick={() => {
        setMenu(null)
        action()
      }}
    >
      {label}
    </MenuItem>
  )

  return (
    <Box
      component="article"
      aria-label={`${name}, ${time}`}
      data-message={message.id}
      // So a search result or a reply can move the keyboard here.
      tabIndex={-1}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: mine ? 'flex-end' : 'flex-start',
        gap: 0.5,
        mt: header ? 2 : 0.75,
        px: 1.5,
        '&:focus': { outline: 'none' },
        '&:focus .chat-bubble': { borderColor: 'st.accent' },
        // The two buttons wait until the message is pointed at. Touch screens can't point.
        '@media (hover: hover)': {
          '&:not(:hover, :focus-within) .chat-actions:not(.open)': { opacity: 0 },
        },
      }}
    >
      {header && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {sender && !mine && <PersonAvatar member={sender} />}
          <Typography variant="subtitle2" component="span">
            {name}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {time}
          </Typography>
        </Box>
      )}
      <Box
        sx={{
          display: 'flex',
          flexDirection: mine ? 'row-reverse' : 'row',
          alignItems: 'center',
          gap: 0.5,
          maxWidth: '100%',
        }}
      >
        <Box
          className="chat-bubble"
          sx={{
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            px: 1.5,
            py: 1,
            border: 1,
            borderColor: mine ? 'st.accentLine' : 'st.line',
            borderRadius: `${radius.card}px`,
            bgcolor: mine ? 'st.accentBg' : 'background.paper',
            opacity: message.state === 'sending' ? 0.7 : 1,
          }}
        >
          {message.replyTo && (
            <ButtonBase
              disabled={!answered}
              onClick={() => answered && props.onGoTo(answered.id)}
              sx={{
                display: 'block',
                textAlign: 'left',
                pl: 1,
                borderLeft: 3,
                borderColor: 'st.accentLine',
                color: 'text.secondary',
                typography: 'caption',
              }}
            >
              {answered ? (
                <>
                  <b>{memberOf(answered.from)?.name}</b>
                  <Box component="span" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
                    {summary(answered)}
                  </Box>
                </>
              ) : (
                'This message was deleted'
              )}
            </ButtonBase>
          )}
          {message.text && (
            <MessageText
              message={message}
              names={chat.members.map((m) => m.name)}
              onNavigate={props.onNavigate}
            />
          )}
          {message.files.map((file) => (
            <Box
              key={file.url + file.name}
              // Players and pictures have no width of their own to give the message.
              sx={{ width: file.kind === 'document' ? 'auto' : layout.chatPictureWidth, maxWidth: '100%' }}
            >
              <ChatFileView file={file} />
            </Box>
          ))}
        </Box>
        {!message.state && (
          <Box
            className={`chat-actions${menu || reacting ? ' open' : ''}`}
            sx={{ display: 'flex', flexShrink: 0 }}
          >
            <IconButton
              size="small"
              aria-label="React"
              title="React"
              aria-haspopup="dialog"
              onClick={(event) => setReacting(event.currentTarget)}
            >
              <AddReactionOutlined fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              aria-label="Message options"
              title="Message options"
              aria-haspopup="menu"
              onClick={(event) => setMenu(event.currentTarget)}
            >
              <MoreHoriz fontSize="small" />
            </IconButton>
          </Box>
        )}
      </Box>
      {message.reactions.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {message.reactions.map(({ emoji: character, by }) => {
            const names = by.map((id) => memberOf(id)?.name).join(', ')
            const picked = by.includes(chat.me)
            return (
              <ButtonBase
                key={character}
                aria-pressed={picked}
                aria-label={`${emoji.find(([e]) => e === character)?.[1] ?? character}, ${names}`}
                title={names}
                onClick={() => props.onReact(message.id, character)}
                sx={{
                  gap: 0.5,
                  px: 1,
                  minHeight: 28,
                  border: 1,
                  borderColor: picked ? 'st.accentLine' : 'st.line',
                  borderRadius: `${radius.pill}px`,
                  bgcolor: picked ? 'st.selected' : 'background.paper',
                  typography: 'caption',
                }}
              >
                {character} {by.length > 1 && by.length}
              </ButtonBase>
            )
          })}
        </Box>
      )}
      {message.state === 'failed' ? (
        <Box role="alert" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Typography variant="caption" color="error">
            Not sent
          </Typography>
          <Button size="small" onClick={() => props.onRetry(message.id)} color="secondary">
            Try again
          </Button>
          <Button size="small" onClick={() => props.onDiscard(message.id)} color="secondary">
            Remove
          </Button>
        </Box>
      ) : (
        (message.state || latest) && (
          <Typography variant="caption" color="textSecondary">
            {message.state ? 'Sending…' : seenText(message, chat)}
          </Typography>
        )
      )}
      <EmojiPicker
        anchor={reacting}
        label="React"
        onPick={(character) => props.onReact(message.id, character)}
        onClose={() => setReacting(null)}
      />
      <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
        {choice('Reply', () => props.onReply(message))}
        {mine && message.text && choice('Edit', () => props.onEdit(message))}
        {!mine && choice('Mark as Unread', () => props.onMarkUnread(message))}
        {message.text && choice('Copy', () => props.onCopy(message))}
        {mine && choice('Info', () => props.onInfo(message))}
        {mine && choice('Delete', () => props.onDelete(message))}
      </Menu>
    </Box>
  )
}

function seenText({ seenBy }: ShownMessage, { members }: Chat) {
  if (!seenBy.length) return 'Sent'
  const others = members.length - 1
  return seenBy.length >= others ? 'Seen by everyone' : `Seen by ${seenBy.length} of ${others}`
}
