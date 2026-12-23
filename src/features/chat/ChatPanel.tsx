import ArrowBack from '@mui/icons-material/ArrowBack'
import InfoOutlined from '@mui/icons-material/InfoOutlined'
import SearchIcon from '@mui/icons-material/Search'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import type { UseQueryResult } from '@tanstack/react-query'
import { useState, type HTMLAttributes, type ReactNode } from 'react'
import type { Chat } from '../../api/types'
import { QueryState } from '../../components/data'
import { layout } from '../../theme'
import { ChatRoom, type ChatRoomProps } from './ChatRoom'

/** What a conversation needs, wherever it is shown. */
export type ConversationProps = Omit<
  ChatRoomProps,
  'chat' | 'search' | 'onSearchDone' | 'details' | 'onNavigate' | 'phone' | 'waitToType'
> & { chat: UseQueryResult<Chat> }

export interface ChatPanelProps extends ConversationProps {
  /** For the heading, so what holds the panel can be named by it. */
  titleId: string
  /** Who or what it's with. */
  title?: string
  /** Small text under the title, e.g. which site this is about. */
  aside?: string
  /** Before the title. */
  handle?: ReactNode
  /** Between the search box and Details. */
  sizeButton?: ReactNode
  closeButton?: ReactNode
  /** Makes the header something to drag by. */
  dragHandlers?: HTMLAttributes<HTMLElement>
  phone?: boolean
  /** Leaves the keyboard where it is, for a conversation that is part of a page. */
  inPage?: boolean
  onNavigate?: () => void
}

/** A whole conversation: title, search and Details, then the messages and the box to write one. */
export function ChatPanel({
  chat,
  titleId,
  title = 'Chat',
  aside,
  handle,
  sizeButton,
  closeButton,
  dragHandlers,
  phone = false,
  inPage = false,
  onNavigate = () => {},
  ...room
}: ChatPanelProps) {
  const [search, setSearch] = useState('')
  const [details, setDetails] = useState(false)
  const [waitToType, setWaitToType] = useState(inPage)
  // Beside the menu's icons a phone has no room for the search box next to the title.
  const searchBelow = inPage && phone
  return (
    <>
      <Box
        {...dragHandlers}
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: searchBelow ? 'wrap' : undefined,
          gap: 0.5,
          pl: handle ? 0.5 : 2,
          pr: 0.5,
          py: 1,
          // The search box's height, also while it is away.
          minHeight: layout.topBarHeight + 4,
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          ...(dragHandlers && { cursor: 'grab', touchAction: 'none', '&:active': { cursor: 'grabbing' } }),
        }}
      >
        {details ? (
          <IconButton
            autoFocus
            aria-label="Back to the chat"
            title="Back"
            onClick={() => {
              setDetails(false)
              // This button goes away, so the keyboard goes to the message box.
              setWaitToType(false)
            }}
          >
            <ArrowBack fontSize="small" />
          </IconButton>
        ) : (
          handle
        )}
        <Box
          sx={{
            flex: details || searchBelow ? 1 : aside ? '0 1 auto' : 'none',
            minWidth: 0,
            userSelect: dragHandlers && 'none',
          }}
        >
          <Typography id={titleId} variant="h2">
            {details ? 'Details' : title}
          </Typography>
          {aside && (
            <Typography variant="caption" component="p" color="textSecondary" sx={{ m: 0 }}>
              {aside}
            </Typography>
          )}
        </Box>
        {!details && (
          <TextField
            size="small"
            type="search"
            placeholder="Search chat"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || !search) return
              event.stopPropagation()
              event.preventDefault()
              setSearch('')
            }}
            slotProps={{
              htmlInput: { 'aria-label': 'Search chat' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
            sx={
              searchBelow
                ? { order: 1, flex: '1 0 100%', pr: 1.5 }
                : { flex: 1, minWidth: 0, maxWidth: layout.chatSearchMaxWidth, ml: inPage ? 'auto' : 1 }
            }
          />
        )}
        {sizeButton}
        {!details && (
          <IconButton
            aria-label="Details"
            title="Details"
            onClick={() => {
              setSearch('')
              setDetails(true)
            }}
          >
            <InfoOutlined fontSize="small" />
          </IconButton>
        )}
        {closeButton}
      </Box>
      <QueryState query={chat} label="your messages">
        {(data) => (
          <ChatRoom
            {...room}
            chat={data}
            search={search}
            onSearchDone={() => setSearch('')}
            details={details}
            phone={phone}
            waitToType={waitToType}
            onNavigate={onNavigate}
          />
        )}
      </QueryState>
    </>
  )
}
