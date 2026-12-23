import type { Chat, ChatFile, ChatFileKind, ChatLink, ChatMessage } from '../../api/types'

/** A message on screen. One that hasn't reached the team yet has a `state`. */
export type ShownMessage = ChatMessage & { state?: 'sending' | 'failed' }

/** What is being written. Kept while the chat is closed. */
export interface Draft {
  text: string
  files: ChatMessage['files']
  /** Accounts, sites and proposals picked from the # list. */
  links: ChatLink[]
  replyTo?: string
  /** The sent message being changed. */
  editing?: string
  /** What was being written before that, to go back to. */
  before?: Draft
}
export const emptyDraft: Draft = { text: '', files: [], links: [] }

/** The team's messages after the last one read. */
export function unreadMessages({ me, messages, lastReadId }: Chat) {
  const lastRead = messages.findIndex((m) => m.id === lastReadId)
  return messages.slice(lastRead + 1).filter((m) => m.from !== me)
}

/** The live chat's rule: a sender's messages within five minutes share one name and time. */
const sameGroupMs = 5 * 60_000
export const startsGroup = (message: ChatMessage, previous?: ChatMessage) =>
  !previous ||
  previous.from !== message.from ||
  Date.parse(message.sentAt) - Date.parse(previous.sentAt) > sameGroupMs

export type TextPart = { text: string; to?: string; href?: string; mention?: boolean }
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Splits a message where it names a record or a person, or has a web address. */
export function textParts(text: string, links: readonly ChatLink[], names: readonly string[]): TextPart[] {
  // Longest first, so "Site #101-0001-01" doesn't win over a longer number that starts the same.
  const labels = [...links.map((l) => l.label), ...names.map((n) => `@${n}`)].sort(
    (a, b) => b.length - a.length,
  )
  const pattern = new RegExp(`(${[...labels.map(escaped), 'https?://[^\\s<>"]*[^\\s<>".,;:!?)]'].join('|')})`)
  return text
    .split(pattern)
    .filter(Boolean)
    .map((part) => {
      const link = links.find((l) => l.label === part)
      if (link) return { text: part, to: link.to }
      if (part.startsWith('@') && names.includes(part.slice(1))) return { text: part, mention: true }
      return /^https?:\/\//.test(part) ? { text: part, href: part } : { text: part }
    })
}

/** What someone is looking for after typing @ or #, up to the caret. Null when they aren't. */
export function lookingFor(text: string, caret: number, links: readonly ChatLink[]) {
  const before = text.slice(0, caret)
  const found = /(^|\s)([@#])([^\s@#][^\n@#]{0,40})?$/.exec(before)
  if (!found) return null
  const at = found.index + found[1].length
  // Not inside a link that was already picked, e.g. "Site #101-0001-01".
  const inLink = links.some(({ label }) => {
    const start = before.lastIndexOf(label)
    return start >= 0 && at >= start && at < start + label.length
  })
  return inLink ? null : { at, kind: found[2] as '@' | '#', search: found[3] ?? '' }
}

/** The live chat's file types. */
const documentTypes = /\.(txt|docx?|xlsx?|pdf|pptx?|csv|zip|rar|7z)$/i
export const fileTypes =
  'image/*,video/*,audio/*,.txt,.doc,.docx,.xls,.xlsx,.pdf,.ppt,.pptx,.csv,.zip,.rar,.7z'

/** Null for a type the chat doesn't take. */
export function fileKind({ name, type }: Pick<File, 'name' | 'type'>): ChatFileKind | null {
  const kind = (['image', 'video', 'audio'] as const).find((k) => type.startsWith(`${k}/`))
  return kind ?? (documentTypes.test(name) ? 'document' : null)
}

/** Files picked on this device, ready to send, and the names of those the chat doesn't take. */
export function toChatFiles(picked: File[]) {
  const files: ChatFile[] = []
  const wrong: string[] = []
  for (const file of picked) {
    const kind = fileKind(file)
    if (kind) files.push({ name: file.name, size: file.size, kind, url: URL.createObjectURL(file) })
    else wrong.push(file.name)
  }
  return { files, wrong }
}

/** A message in one line, for a reply. */
export const summary = ({ text, files }: Pick<ChatMessage, 'text' | 'files'>) =>
  text || files.map((f) => f.name).join(', ')

/** "2 unread messages", or nothing. */
export const unreadText = (unread: number) =>
  unread ? `, ${unread} unread ${unread === 1 ? 'message' : 'messages'}` : ''
