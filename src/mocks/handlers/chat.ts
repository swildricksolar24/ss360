import { http, HttpResponse } from 'msw'
import type {
  Chat,
  ChatCampaign,
  ChatMessage,
  ChatPerson,
  NewChatCampaign,
  NewChatMessage,
  PortalUser,
} from '../../api/types'
import { signedInUser } from '../../features/auth/signedInUser'
import { summary, unreadMessages } from '../../features/chat/message'
import {
  chatContacts,
  chatLinksFor,
  favoriteContacts,
  isOnline,
  personAnswer,
  sampleCampaign,
  sampleChat,
  samplePersonChat,
  sampleSiteChat,
  teamAnswer,
} from '../data/chat'
import { dealershipOfUser } from '../data/dealerships'

interface Room {
  chat: Chat
  /** When the last message was sent, until the team has answered it. */
  waitingSince: number | null
  /** Who answers, and what. */
  answer: { from: string; text: string }
}
/** By site number, both people for a personal one, or '' for the general conversation. Each starts when it is first asked for. */
const rooms = new Map<string, Room>()

/** Puts the conversations back, between tests. */
export const resetSampleChat = () => {
  rooms.clear()
  favorites.clear()
  campaigns.clear()
}
/** By the email of who sent them, newest first. */
const campaigns = new Map<string, ChatCampaign[]>()
const myCampaigns = () => campaigns.get(signedInUser().email) ?? [sampleCampaign()]
/** By the email of whose they are. */
const favorites = new Map<string, Set<string>>()
function favoriteIds() {
  const { email } = signedInUser()
  const ids = favorites.get(email) ?? new Set(favoriteContacts())
  favorites.set(email, ids)
  return ids
}

type InRoom = { siteNumber?: string; personId?: string }

function roomFor({ siteNumber = '', personId }: InRoom): Room {
  const key = personId ? `${signedInUser().email}/${personId}` : siteNumber
  const person = personId && chatContacts().find((u) => u.id === personId)
  const room = rooms.get(key) ?? {
    chat: person ? samplePersonChat(person) : siteNumber ? sampleSiteChat(siteNumber) : sampleChat(),
    waitingSince: null,
    answer: person ? { from: 'them', text: personAnswer } : teamAnswer,
  }
  rooms.set(key, room)
  return room
}

function toPerson(user: PortalUser): ChatPerson {
  const { chat } = roomFor({ personId: user.id })
  const last = chat.messages.at(-1)
  const unread = unreadMessages(chat)
  const name = signedInUser().name
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    company: dealershipOfUser(user.id).company,
    phone: user.phone,
    email: user.email,
    online: isOnline(user),
    favorite: favoriteIds().has(user.id),
    lastMessage: last ? { text: summary(last), sentAt: last.sentAt } : null,
    unread: unread.length,
    mentioned: unread.some((m) => name && m.text.includes(`@${name}`)),
  }
}

const done = () => new HttpResponse(null, { status: 204 })
const now = () => new Date().toISOString()
const notFound = () => new HttpResponse(null, { status: 404 })

/** The made-up team: online people see a message soon, then one of them writes back. */
function letTeamAnswer(room: Room) {
  const { chat, waitingSince, answer } = room
  if (waitingSince === null) return
  const waited = Date.now() - waitingSince
  if (waited < teamAnswer.typingAfter) return
  const online = chat.members.filter((m) => m.online && m.id !== chat.me)
  for (const message of chat.messages) {
    if (message.from !== chat.me) continue
    for (const { id } of online)
      if (!message.seenBy.some((s) => s.member === id)) message.seenBy.push({ member: id, at: now() })
  }
  chat.typing = answer.from
  if (waited < teamAnswer.sentAfter) return
  chat.typing = null
  room.waitingSince = null
  addMessage(chat, answer.from, { id: `answer-${chat.messages.length}`, text: answer.text })
}

function addMessage(
  chat: Chat,
  from: string,
  { id, text, files = [], links = [], replyTo }: Partial<NewChatMessage> & Pick<ChatMessage, 'id' | 'text'>,
) {
  chat.messages.push({ id, text, files, links, replyTo, from, sentAt: now(), reactions: [], seenBy: [] })
}

type InMessage = InRoom & { id: string }

/** What a conversation can do, at the general one's address, a site's or a person's. */
const handlersAt = (path: string) => [
  http.get<InRoom>(path, ({ params }) => {
    const room = roomFor(params)
    letTeamAnswer(room)
    return HttpResponse.json(room.chat)
  }),
  http.post<InRoom>(`${path}/messages`, async ({ params, request }) => {
    const room = roomFor(params)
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
    const { chat } = roomFor(params)
    const message = chat.messages.find((m) => m.id === params.id && m.from === chat.me)
    if (!message) return notFound()
    Object.assign(message, await request.json(), { edited: true })
    return done()
  }),
  http.delete<InMessage>(`${path}/messages/:id`, ({ params }) => {
    const { chat } = roomFor(params)
    const index = chat.messages.findIndex((m) => m.id === params.id && m.from === chat.me)
    if (index < 0) return notFound()
    chat.messages.splice(index, 1)
    // The place read up to moves to the message before it.
    if (chat.lastReadId === params.id) chat.lastReadId = chat.messages[index - 1]?.id ?? null
    return done()
  }),
  http.post<InMessage>(`${path}/messages/:id/reactions`, async ({ params, request }) => {
    const { chat } = roomFor(params)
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
  http.put<InRoom>(`${path}/last-read`, async ({ params, request }) => {
    const { lastReadId } = (await request.json()) as unknown as { lastReadId: string | null }
    roomFor(params).chat.lastReadId = lastReadId
    return done()
  }),
]

/** The chats (see src/api/chat.ts). Nothing leaves the browser; they start over when the page reloads. */
export const chatHandlers = [
  http.get('/api/chat/links', ({ request }) =>
    HttpResponse.json(chatLinksFor(new URL(request.url).searchParams.get('search') ?? '')),
  ),
  http.get('/api/chat/people', () => {
    if (signedInUser().role === 'Dealer') return new HttpResponse(null, { status: 403 })
    for (const room of rooms.values()) letTeamAnswer(room)
    return HttpResponse.json(chatContacts().map(toPerson))
  }),
  http.post('/api/chat/people', async ({ request }) => {
    if (signedInUser().role === 'Dealer') return new HttpResponse(null, { status: 403 })
    const { ids, favorite, read } = (await request.json()) as {
      ids: string[]
      favorite?: boolean
      read?: true
    }
    for (const id of ids) {
      if (favorite === true) favoriteIds().add(id)
      if (favorite === false) favoriteIds().delete(id)
      const { chat } = roomFor({ personId: id })
      if (read) chat.lastReadId = chat.messages.at(-1)?.id ?? null
    }
    return done()
  }),
  http.get('/api/chat/campaigns', () =>
    signedInUser().role === 'Dealer'
      ? new HttpResponse(null, { status: 403 })
      : HttpResponse.json(myCampaigns()),
  ),
  http.post('/api/chat/campaigns', async ({ request }) => {
    if (signedInUser().role === 'Dealer') return new HttpResponse(null, { status: 403 })
    const { contactIds, ...campaign } = (await request.json()) as NewChatCampaign
    const contacts = chatContacts().filter((u) => contactIds.includes(u.id))
    const empty = !campaign.name.trim() || !(campaign.text || campaign.files.length)
    if (empty || !contacts.length || contacts.length < contactIds.length)
      return new HttpResponse(null, { status: 400 })
    const earlier = myCampaigns()
    // Sent again after its answer got lost: once is enough.
    if (earlier.some((c) => c.id === campaign.id)) return done()
    for (const { id } of contacts) {
      const room = roomFor({ personId: id })
      addMessage(room.chat, room.chat.me, campaign)
      room.chat.lastReadId = campaign.id
      room.waitingSince = Date.now()
    }
    const sent: ChatCampaign = {
      ...campaign,
      sentAt: now(),
      contacts: contacts.map((u) => ({ id: u.id, name: u.name, role: u.role, online: isOnline(u) })),
    }
    campaigns.set(signedInUser().email, [sent, ...earlier])
    return done()
  }),
  ...handlersAt('/api/chat'),
  ...handlersAt('/api/people/:personId/chat'),
  ...handlersAt('/api/sites/:siteNumber/chat'),
]
