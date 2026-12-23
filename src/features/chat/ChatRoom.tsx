import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from 'react'
import type { Chat, ChatFile, ChatLink, NewChatMessage } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import { formatDateTime } from '../../lib/format'
import { ChatComposer } from './ChatComposer'
import { ChatDetails } from './ChatDetails'
import { ChatMessages } from './ChatMessages'
import { emptyDraft, fileKind, summary, unreadMessages, type Draft, type ShownMessage } from './message'
import type { VoiceTools } from './voice'

/** What the chat can ask the API to do. */
export interface ChatCalls {
  send: (message: NewChatMessage) => void
  /** Sends a message again that didn't get through. */
  retry: (id: string) => void
  discard: (id: string) => void
  edit: (message: { id: string; text: string; links: ChatLink[] }) => Promise<unknown>
  remove: (id: string) => Promise<unknown>
  react: (reaction: { id: string; emoji: string }) => Promise<unknown>
  markRead: (lastReadId: string | null) => Promise<unknown>
}

export interface ChatRoomProps {
  chat: Chat
  /** Messages still on their way, or that didn't get through. */
  outbox: ShownMessage[]
  draft: Draft
  onDraft: (draft: Draft) => void
  calls: ChatCalls
  /** Shows the messages with these words instead. */
  search: string
  onSearchDone: () => void
  /** Shows the members and shared files instead. */
  details: boolean
  phone?: boolean
  /** Leaves the keyboard where it is until Reply or Edit is chosen. */
  waitToType?: boolean
  onNavigate: () => void
  onSay: (text: string) => void
  tools?: VoiceTools
}

const tryAgain = 'Check your connection and try again.'

/** Everything under the chat's header: the messages and the box to write one. */
export function ChatRoom({
  chat,
  outbox,
  draft,
  onDraft,
  calls,
  search,
  onSearchDone,
  details,
  phone = false,
  waitToType = phone,
  onNavigate,
  onSay,
  tools,
}: ChatRoomProps) {
  const input = useRef<HTMLTextAreaElement>(null)
  const [target, setTarget] = useState<{ id: string } | null>(null)
  const [firstUnreadId, setFirstUnreadId] = useState(() => unreadMessages(chat)[0]?.id)
  /** Marked as unread by hand, so it stays that way until the chat is opened again or answered. */
  const [keepUnread, setKeepUnread] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<ShownMessage | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  const messages = [...chat.messages, ...outbox.filter((o) => !chat.messages.some((m) => m.id === o.id))]
  const people = chat.members.filter((m) => m.id !== chat.me)
  const nameOf = (id?: string) => chat.members.find((m) => m.id === id)?.name ?? 'Former member'
  const answered = chat.messages.find((m) => m.id === draft.replyTo)
  const words = search.trim().toLowerCase()

  // What is on screen has been read.
  const { markRead } = calls
  const latestId = chat.messages.at(-1)?.id
  const unread = !keepUnread && unreadMessages(chat).length > 0
  useEffect(() => {
    // If it fails, the count stays until the next message.
    if (unread && latestId) markRead(latestId).catch(() => {})
  }, [unread, latestId, markRead])

  // Ready to type when the chat opens or comes back from Details, and after choosing Reply or Edit.
  // Phones always wait for that choice, since the keyboard would cover the messages.
  const answering = Boolean(draft.replyTo ?? draft.editing)
  useEffect(() => {
    if (!details && ((!phone && !waitToType) || answering)) input.current?.focus()
  }, [draft.replyTo, draft.editing, details, phone, waitToType, answering])

  function send({ text, files, links, replyTo }: Draft) {
    setKeepUnread(false)
    calls.send({
      id: crypto.randomUUID(),
      text: text.trim(),
      files,
      links: links.filter((l) => text.includes(l.label)),
      replyTo,
    })
  }

  async function sendDraft() {
    if (!draft.editing) {
      send(draft)
      return onDraft(emptyDraft)
    }
    setSaving(true)
    try {
      const { editing: id, text, links } = draft
      await calls.edit({ id, text: text.trim(), links: links.filter((l) => text.includes(l.label)) })
      onDraft(draft.before ?? emptyDraft)
    } catch {
      onSay(`Couldn't save the change. ${tryAgain}`)
    } finally {
      setSaving(false)
    }
  }

  const toChatFile = (file: File): ChatFile[] => {
    const kind = fileKind(file)
    return kind ? [{ name: file.name, size: file.size, kind, url: URL.createObjectURL(file) }] : []
  }
  function addFiles(files: File[]) {
    const wrong = files.filter((f) => !fileKind(f)).map((f) => f.name)
    if (wrong.length) onSay(`The chat can't take this type of file: ${wrong.join(', ')}`)
    onDraft({ ...draft, files: [...draft.files, ...files.flatMap(toChatFile)] })
  }

  async function copy(message: ShownMessage) {
    try {
      await navigator.clipboard.writeText(message.text)
      onSay('Message copied.')
    } catch {
      onSay("Your browser didn't let us copy the message.")
    }
  }

  function markUnread({ id }: ShownMessage) {
    const index = chat.messages.findIndex((m) => m.id === id)
    setKeepUnread(true)
    setFirstUnreadId(id)
    calls
      .markRead(chat.messages[index - 1]?.id ?? null)
      .then(() => onSay('Marked as unread.'))
      .catch(() => onSay(`Couldn't mark the message as unread. ${tryAgain}`))
  }

  const canDrop = !draft.editing && !details
  const hasFiles = (event: DragEvent) => canDrop && event.dataTransfer.types.includes('Files')
  const covered = Boolean(words) || details

  return (
    <Box
      onDragOver={(event) => {
        if (!hasFiles(event)) return
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return
        event.preventDefault()
        setDragging(false)
        addFiles([...event.dataTransfer.files])
      }}
      sx={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}
    >
      {/* Stays in place under the search results and details, so it keeps where it was scrolled to. */}
      <Box inert={covered} sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
        <ChatMessages
          chat={chat}
          messages={messages}
          firstUnreadId={firstUnreadId}
          target={target}
          onReact={(id, emoji) => {
            calls.react({ id, emoji }).catch(() => onSay(`Couldn't add the reaction. ${tryAgain}`))
          }}
          onReply={({ id }) =>
            onDraft({ ...(draft.editing ? (draft.before ?? emptyDraft) : draft), replyTo: id })
          }
          onEdit={({ id, text, links }) =>
            onDraft({ ...emptyDraft, text, links, editing: id, before: draft.before ?? draft })
          }
          onCopy={(message) => void copy(message)}
          onMarkUnread={markUnread}
          onInfo={({ id }) => setInfo(id)}
          onDelete={setDeleting}
          onRetry={calls.retry}
          onDiscard={calls.discard}
          onGoTo={(id) => setTarget({ id })}
          onNavigate={onNavigate}
        />
      </Box>
      <Box inert={details}>
        <ChatComposer
          draft={draft}
          onChange={onDraft}
          people={people}
          replyingTo={answered && { name: nameOf(answered.from), text: summary(answered) }}
          onSend={() => void sendDraft()}
          onSendVoice={(file) => send({ ...emptyDraft, files: toChatFile(file) })}
          onAddFiles={addFiles}
          onCancelEdit={() => onDraft(draft.before ?? emptyDraft)}
          onSay={onSay}
          saving={saving}
          enterSends={!phone}
          inputRef={input}
          tools={tools}
        />
      </Box>

      {covered && (
        <Cover label={details ? 'Details' : 'Search results'}>
          {details ? (
            <ChatDetails chat={chat} onNavigate={onNavigate} />
          ) : (
            <SearchResults
              messages={chat.messages.filter((m) => summary(m).toLowerCase().includes(words))}
              nameOf={nameOf}
              onPick={(id) => {
                onSearchDone()
                setTarget({ id })
              }}
            />
          )}
        </Cover>
      )}
      {dragging && (
        <Cover label="Drop files">
          <Box sx={{ height: '100%', display: 'grid', placeContent: 'center', textAlign: 'center' }}>
            <Typography variant="h3" component="p" sx={{ m: 0 }}>
              Drop files to share in this chat
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Images, videos, audio, documents and more
            </Typography>
          </Box>
        </Cover>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete this message?"
          confirmLabel="Delete"
          failedMessage={`Couldn't delete the message. ${tryAgain}`}
          onConfirm={() => calls.remove(deleting.id)}
          onClose={() => {
            setDeleting(null)
            // The message's own button is gone with it.
            setTimeout(() => input.current?.focus())
          }}
        >
          <Typography variant="body1">It goes away for everyone in the chat. You can't undo this.</Typography>
        </ConfirmDialog>
      )}
      <MessageInfo
        message={chat.messages.find((m) => m.id === info)}
        people={people}
        onClose={() => setInfo(null)}
      />
    </Box>
  )
}

/** Takes the place of the conversation for a while. */
const Cover = ({ label, children }: { label: string; children: ReactNode }) => (
  <Box
    component="section"
    aria-label={label}
    sx={{ position: 'absolute', inset: 0, overflowY: 'auto', p: 2, bgcolor: 'background.default' }}
  >
    {children}
  </Box>
)

interface SearchResultsProps {
  messages: ShownMessage[]
  nameOf: (id: string) => string
  onPick: (id: string) => void
}

function SearchResults({ messages, nameOf, onPick }: SearchResultsProps) {
  return (
    <>
      <Typography role="status" variant="body2" color="textSecondary" sx={{ mb: 1 }}>
        {messages.length
          ? `${messages.length} ${messages.length === 1 ? 'message' : 'messages'} found`
          : 'No matching messages found'}
      </Typography>
      {messages.toReversed().map((message) => (
        <ButtonBase
          key={message.id}
          onClick={() => onPick(message.id)}
          sx={{
            display: 'block',
            width: '100%',
            textAlign: 'left',
            px: 1,
            py: 1.25,
            borderBottom: 1,
            borderColor: 'st.line',
            '&:hover': { bgcolor: 'st.hover' },
          }}
        >
          <Box component="span" sx={{ typography: 'subtitle2' }}>
            {nameOf(message.from)}
          </Box>{' '}
          <Box component="span" sx={{ typography: 'caption', color: 'text.secondary' }}>
            {formatDateTime(message.sentAt)}
          </Box>
          <Box component="span" sx={{ display: 'block', typography: 'body2', overflowWrap: 'anywhere' }}>
            {summary(message)}
          </Box>
        </ButtonBase>
      ))}
    </>
  )
}

interface MessageInfoProps {
  message?: ShownMessage
  people: Chat['members']
  onClose: () => void
}

/** Who has seen a message, and when. */
function MessageInfo({ message, people, onClose }: MessageInfoProps) {
  const titleId = useId()
  return (
    <Dialog open={Boolean(message)} onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="xs">
      <DialogTitle id={titleId}>Message info</DialogTitle>
      <DialogContent>
        <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: '1fr auto', gap: 1 }}>
          {people.map(({ id, name }) => {
            const seen = message?.seenBy.find((s) => s.member === id)
            return (
              <Box key={id} sx={{ display: 'contents' }}>
                <Box component="dt" sx={{ typography: 'subtitle2' }}>
                  {name}
                </Box>
                <Box component="dd" sx={{ m: 0, typography: 'body2', color: 'text.secondary' }}>
                  {seen ? `Seen ${formatDateTime(seen.at)}` : 'Not seen yet'}
                </Box>
              </Box>
            )
          })}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  )
}
