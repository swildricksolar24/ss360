import ArrowBack from '@mui/icons-material/ArrowBack'
import NotificationsNone from '@mui/icons-material/NotificationsNone'
import NotificationsOff from '@mui/icons-material/NotificationsOffOutlined'
import IconButton from '@mui/material/IconButton'
import { useId, useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { personRoom } from '../../api/chat'
import type { ChatPerson } from '../../api/types'
import { ChatPanel } from './ChatPanel'
import { useConversation } from './useConversation'

export interface PersonChatProps {
  person: ChatPerson
  phone: boolean
}

/** The office's conversation with one person. Give it the person's id as its key. */
export function PersonChat({ person, phone }: PersonChatProps) {
  const titleId = useId()
  const [muted, setMuted] = useState(false)
  const { room, notice } = useConversation(true, personRoom(person.id))
  const bell = muted ? 'Turn notifications on' : 'Turn notifications off'
  return (
    <>
      <ChatPanel
        {...room}
        titleId={titleId}
        title={person.name}
        aside={[person.role, person.phone, person.email, person.company].join(' · ')}
        phone={phone}
        inPage
        handle={
          phone && (
            <IconButton component={RouterLink} to="/chat" aria-label="Back to people" title="Back">
              <ArrowBack fontSize="small" />
            </IconButton>
          )
        }
        sizeButton={
          <IconButton aria-label={bell} title={bell} onClick={() => setMuted(!muted)}>
            {muted ? <NotificationsOff fontSize="small" /> : <NotificationsNone fontSize="small" />}
          </IconButton>
        }
      />
      {notice}
    </>
  )
}
