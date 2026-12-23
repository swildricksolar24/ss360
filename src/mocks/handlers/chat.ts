import { http, HttpResponse } from 'msw'
import type { Chat, ChatMessage, NewChatMessage } from '../../api/types'
import { chatLinksFor, sampleChat, sampleSiteChat, teamAnswer } from '../data/chat'

interface Room {
  chat: Chat
  /** When the last message was sent, until the team has answered it. */
  waitingSince: number | null
}
/** By site number, or '' for the general conversation. Each starts when it is first asked for. */
const rooms = new Map<string, Room>()

/** Puts the conversations back, between tests. */
export const resetSampleChat = () => rooms.clear()

function roomFor(siteNumber = ''): Room {
  const room = rooms.get(siteNumber) ?? {
    chat: siteNumber ? sampleSiteChat(siteNumber) : sampleChat(),
    waitingSince: null,
  }
  rooms.set(siteNumber, room)
  return room
}

const done = () => new HttpResponse(null, { status: 204 })
const now = () => new Date().toISOString()
const notFound = () => new HttpResponse(null, { status: 404 })

/** The made-up team: online people see a message soon, then one of them writes back. */
function letTeamAnswer(room: Room) {
  const { chat, waitingSince } = room
  if (waitingSince === null) return
  const waited = Date.now() - waitingSince
  if (waited < teamAnswer.typingAfter) return
  const online = chat.members.filter((m) => m.online && m.id !== chat.me)
  for (const message of chat.messages) {
    if (message.from !== chat.me) continue
    for (const { id } of online)
      if (!message.seenBy.some((s) => s.member === id)) message.seenBy.push({ member: id, at: now() })
  }
  chat.typing = teamAnswer.from
  if (waited < teamAnswer.sentAfter) return
  chat.typing = null
  room.waitingSince = null
  addMessage(chat, teamAnswer.from, { id: `answer-${chat.messages.length}`, text: teamAnswer.text })
}

function addMessage(
  chat: Chat,
  from: string,
  message: Partial<NewChatMessage> & Pick<ChatMessage, 'id' | 'text'>,
) {
  chat.messages.push({ files: [], links: [], ...message, from, sentAt: now(), reactions: [], seenBy: [] })
}

type InSite = { siteNumber?: string }
type InMessage = InSite & { id: string }

/** What a conversation can do, at the general one's address or a site's. */
const handlersAt = (path: string) => [
  http.get<InSite>(path, ({ params }) => {
    const room = roomFor(params.siteNumber)
    letTeamAnswer(room)
    return HttpResponse.json(room.chat)
  }),
  http.post<InSite>(`${path}/messages`, async ({ params, request }) => {
    const room = roomFor(params.siteNumber)
    const message = (await request.json()) as unknown as NewChatMessage
    // Sent again after its answer got lost: once is enough.
    if (!room.chat.messages.some((m) => m.id === message.id)) {
      addMessage(room.chat, room.chat.me, message)
      room.chat.lastReadId = message.id
      room.waitingSince = Date.now()
    }
    return done()
  }),
  http.put<InMessage>(`${path}/messages/:id`, async ({ params, request }) => {
    const { chat } = roomFor(params.siteNumber)
    const message = chat.messages.find((m) => m.id === params.id && m.from === chat.me)
    if (!message) return notFound()
    Object.assign(message, await request.json(), { edited: true })
    return done()
  }),
  http.delete<InMessage>(`${path}/messages/:id`, ({ params }) => {
    const { chat } = roomFor(params.siteNumber)
    const index = chat.messages.findIndex((m) => m.id === params.id && m.from === chat.me)
    if (index < 0) return notFound()
    chat.messages.splice(index, 1)
    // The place read up to moves to the message before it.
    if (chat.lastReadId === params.id) chat.lastReadId = chat.messages[index - 1]?.id ?? null
    return done()
  }),
  http.post<InMessage>(`${path}/messages/:id/reactions`, async ({ params, request }) => {
    const { chat } = roomFor(params.siteNumber)
    const message = chat.messages.find((m) => m.id === params.id)
    if (!message) return notFound()
    const { emoji } = (await request.json()) as unknown as { emoji: string }
    const by = message.reactions.find((r) => r.emoji === emoji)?.by ?? []
    const next = by.includes(chat.me) ? by.filter((id) => id !== chat.me) : [...by, chat.me]
    message.reactions = message.reactions.some((r) => r.emoji === emoji)
      ? message.reactions.map((r) => (r.emoji === emoji ? { emoji, by: next } : r)).filter((r) => r.by.length)
      : [...message.reactions, { emoji, by: next }]
    return done()
  }),
  http.put<InSite>(`${path}/last-read`, async ({ params, request }) => {
    const { lastReadId } = (await request.json()) as unknown as { lastReadId: string | null }
    roomFor(params.siteNumber).chat.lastReadId = lastReadId
    return done()
  }),
]

/** The chats (see src/api/chat.ts). Nothing leaves the browser; they start over when the page reloads. */
export const chatHandlers = [
  http.get('/api/chat/links', ({ request }) =>
    HttpResponse.json(chatLinksFor(new URL(request.url).searchParams.get('search') ?? '')),
  ),
  ...handlersAt('/api/chat'),
  ...handlersAt('/api/sites/:siteNumber/chat'),
]
