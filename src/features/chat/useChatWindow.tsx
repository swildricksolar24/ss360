import type { Theme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useRef, useState } from 'react'
import { ChatWindow } from './ChatWindow'
import { unreadMessages } from './message'
import { startingPlace } from './place'
import { useConversation } from './useConversation'

/**
 * The chat with the Solar Topps team. Render `chatWindow` once. `openChat` and `toggleChat` take the
 * button to return the keyboard to afterwards. What is being written is kept while it is closed.
 */
export function useChatWindow() {
  const phone = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))
  const [open, setOpen] = useState(false)
  const [place, setPlace] = useState(startingPlace)
  const { room, notice } = useConversation(open)
  const opener = useRef<HTMLElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    if (wasOpen.current && !open) opener.current?.focus()
    wasOpen.current = open
  }, [open])

  function openChat(button: HTMLElement) {
    opener.current = button
    setOpen(true)
  }

  const chatWindow = (
    <>
      {open && (
        <ChatWindow {...room} place={place} onPlace={setPlace} onClose={() => setOpen(false)} phone={phone} />
      )}
      {notice}
    </>
  )

  return {
    chatWindow,
    chatOpen: open,
    unreadCount: room.chat.data ? unreadMessages(room.chat.data).length : 0,
    openChat,
    toggleChat: (button: HTMLElement) => (open ? setOpen(false) : openChat(button)),
  }
}
