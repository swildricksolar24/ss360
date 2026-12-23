import { createContext, useContext } from 'react'
import { emptyDraft, type Draft, type ShownMessage } from './message'

/** What a conversation has that the team hasn't got yet. */
export interface KeptChat {
  draft: Draft
  /** Messages still on their way, or that didn't get through. */
  outbox: ShownMessage[]
}
const nothingKept: KeptChat = { draft: emptyDraft, outbox: [] }

export interface KeptChats {
  /** By site number, or '' for the conversation in the floating window. */
  kept: Record<string, KeptChat>
  change: (key: string, change: (chat: KeptChat) => KeptChat) => void
}
export const KeptChatsContext = createContext<KeptChats | null>(null)

/** Changes one conversation, starting from nothing. */
export const changeKept = (
  all: KeptChats['kept'],
  key: string,
  change: (chat: KeptChat) => KeptChat,
): KeptChats['kept'] => ({ ...all, [key]: change(all[key] ?? nothingKept) })

/** One conversation's unsent messages. They stay while the person looks at other pages. */
export function useKeptChat(key: string) {
  const chats = useContext(KeptChatsContext)
  if (!chats) throw new Error('useKeptChat needs <KeptChatsProvider>')
  const { kept, change } = chats
  return {
    ...(kept[key] ?? nothingKept),
    setDraft: (draft: Draft) => change(key, (chat) => ({ ...chat, draft })),
    setOutbox: (next: (outbox: ShownMessage[]) => ShownMessage[]) =>
      change(key, (chat) => ({ ...chat, outbox: next(chat.outbox) })),
  }
}
