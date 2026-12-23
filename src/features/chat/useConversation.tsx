import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'
import {
  useChat,
  useDeleteMessage,
  useEditMessage,
  useMarkRead,
  useReact,
  useSendMessage,
} from '../../api/chat'
import type { NewChatMessage } from '../../api/types'
import type { ChatCalls } from './ChatRoom'
import { useKeptChat } from './keptChats'
import type { ShownMessage } from './message'

/**
 * One conversation: a site's own, or without a site the one with the Solar Topps team in the floating
 * window. The office's own with a person goes by `personRoom(id)`. `room` is what <ChatPanel> needs. Render `notice` once.
 */
export function useConversation(open: boolean, siteNumber?: string) {
  const { draft, outbox, setDraft, setOutbox } = useKeptChat(siteNumber ?? '')
  const [said, setSaid] = useState<string | null>(null)
  const chat = useChat(open, siteNumber)
  const sendMessage = useSendMessage(siteNumber)
  const editMessage = useEditMessage(siteNumber)
  const deleteMessage = useDeleteMessage(siteNumber)
  const react = useReact(siteNumber)
  const markRead = useMarkRead(siteNumber)

  async function deliver(message: NewChatMessage) {
    try {
      await sendMessage.mutateAsync(message)
      setOutbox((all) => all.filter((m) => m.id !== message.id))
    } catch {
      setOutbox((all) => all.map((m) => (m.id === message.id ? { ...m, state: 'failed' } : m)))
    }
  }

  const calls: ChatCalls = {
    send: (message) => {
      const waiting: ShownMessage = {
        ...message,
        from: chat.data?.me ?? '',
        sentAt: new Date().toISOString(),
        reactions: [],
        seenBy: [],
        state: 'sending',
      }
      setOutbox((all) => [...all, waiting])
      void deliver(message)
    },
    retry: (id) => {
      const message = outbox.find((m) => m.id === id)
      if (!message) return
      setOutbox((all) => all.map((m) => (m.id === id ? { ...m, state: 'sending' } : m)))
      const { text, files, links, replyTo } = message
      void deliver({ id, text, files, links, replyTo })
    },
    discard: (id) => setOutbox((all) => all.filter((m) => m.id !== id)),
    edit: editMessage.mutateAsync,
    remove: deleteMessage.mutateAsync,
    react: react.mutateAsync,
    markRead: markRead.mutateAsync,
  }

  const notice = (
    <Snackbar
      open={said !== null}
      autoHideDuration={5000}
      onClose={(_, reason) => reason !== 'clickaway' && setSaid(null)}
      message={said}
    />
  )
  return { room: { chat, outbox, draft, onDraft: setDraft, calls, onSay: setSaid }, notice }
}
