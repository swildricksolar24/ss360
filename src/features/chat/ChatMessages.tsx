import ArrowDownward from '@mui/icons-material/ArrowDownward'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Chat } from '../../api/types'
import { ChatMessageItem, type MessageActions } from './ChatMessageItem'
import { startsGroup, type ShownMessage } from './message'

export interface ChatMessagesProps extends MessageActions {
  chat: Chat
  /** The chat's messages, then any still on their way. */
  messages: ShownMessage[]
  /** The "Last read" line goes above this message. */
  firstUnreadId?: string
  /** A message to bring into view. A new object brings it there again. */
  target: { id: string } | null
}

/** The conversation. Opens at the first unread message, or at the end. */
export function ChatMessages({ chat, messages, firstUnreadId, target, ...actions }: ChatMessagesProps) {
  const box = useRef<HTMLDivElement>(null)
  const atEnd = useRef(true)
  const [scrolledUp, setScrolledUp] = useState(false)
  const last = messages.at(-1)
  const lastSeen = useRef(last?.id)
  const lastMine = messages.findLast((m) => m.from === chat.me && !m.state)?.id
  const typing = chat.members.find((m) => m.id === chat.typing)

  const toEnd = () => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }

  useLayoutEffect(() => {
    const line = box.current?.querySelector<HTMLElement>('[data-last-read]')
    if (!line) return toEnd()
    box.current!.scrollTop = line.offsetTop
    atEnd.current = false
  }, [])

  // Follows the conversation, unless the person has scrolled up to read. Their own always shows.
  const mine = last?.from === chat.me
  useEffect(() => {
    const added = lastSeen.current !== last?.id
    lastSeen.current = last?.id
    if (atEnd.current || (added && mine)) toEnd()
  }, [last?.id, mine, typing])

  useEffect(() => {
    if (!target || !box.current) return
    const message = [...box.current.querySelectorAll<HTMLElement>('[data-message]')].find(
      (m) => m.dataset.message === target.id,
    )
    if (!message) return
    box.current.scrollTop = message.offsetTop - (box.current.clientHeight - message.offsetHeight) / 2
    message.focus({ preventScroll: true })
  }, [target])

  return (
    <Box sx={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex' }}>
      <Box
        ref={box}
        role="log"
        aria-label="Messages"
        tabIndex={0}
        onScroll={({ currentTarget: b }) => {
          atEnd.current = b.scrollHeight - b.scrollTop - b.clientHeight < 40
          setScrolledUp(!atEnd.current)
        }}
        sx={{ position: 'relative', flex: 1, overflowY: 'auto', pb: 1.5, bgcolor: 'background.default' }}
      >
        {messages.length === 0 && (
          <Typography variant="body2" color="textSecondary" sx={{ p: 1.5, textAlign: 'center' }}>
            No messages yet. Write to the Solar Topps team below.
          </Typography>
        )}
        {messages.map((message, index) => {
          const firstUnread = message.id === firstUnreadId
          return (
            <Fragment key={message.id}>
              {firstUnread && (
                <Divider
                  data-last-read=""
                  sx={{
                    pt: 2,
                    color: 'st.accent',
                    typography: 'caption',
                    '&::before, &::after': { borderColor: 'st.accentLine' },
                  }}
                >
                  Last read
                </Divider>
              )}
              <ChatMessageItem
                {...actions}
                message={message}
                chat={chat}
                header={firstUnread || startsGroup(message, messages[index - 1])}
                latest={message.id === lastMine}
              />
            </Fragment>
          )
        })}
        {typing && (
          <Typography variant="caption" component="p" color="textSecondary" sx={{ px: 1.5, pt: 1.5, m: 0 }}>
            {typing.name} is typing…
          </Typography>
        )}
      </Box>
      {scrolledUp && (
        <Button
          size="small"
          variant="outlined"
          startIcon={<ArrowDownward />}
          onClick={toEnd}
          sx={{ position: 'absolute', bottom: 8, left: '50%', transform: 'translateX(-50%)' }}
        >
          Latest messages
        </Button>
      )}
    </Box>
  )
}
