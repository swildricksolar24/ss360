import AttachFile from '@mui/icons-material/AttachFile'
import CloseIcon from '@mui/icons-material/Close'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import EmojiEmotionsOutlined from '@mui/icons-material/EmojiEmotionsOutlined'
import InsertDriveFileOutlined from '@mui/icons-material/InsertDriveFileOutlined'
import MicNoneOutlined from '@mui/icons-material/MicNoneOutlined'
import SendIcon from '@mui/icons-material/Send'
import StopCircleOutlined from '@mui/icons-material/StopCircleOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputBase from '@mui/material/InputBase'
import Typography from '@mui/material/Typography'
import {
  useDeferredValue,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { useChatLinks } from '../../api/chat'
import type { ChatMember } from '../../api/types'
import { formatSize } from '../../components/form'
import { radius } from '../../theme'
import { fileTypes, lookingFor, type Draft } from './message'
import { EmojiPicker } from './EmojiPicker'
import { Suggestions, type Suggestion } from './Suggestions'
import { useVoiceRecorder } from './useVoiceRecorder'
import { voiceTools, type VoiceTools } from './voice'

export interface ChatComposerProps {
  draft: Draft
  onChange: (draft: Draft) => void
  /** Who can be named with @. */
  people: ChatMember[]
  /** The message being answered. */
  replyingTo?: { name: string; text: string }
  /** Sends the draft, or saves the message being changed. */
  onSend: () => void
  /** Sends a voice message by itself. */
  onSendVoice: (recording: File) => void
  onAddFiles: (files: File[]) => void
  onCancelEdit: () => void
  /** Something to tell the person, e.g. that the microphone is off. */
  onSay: (text: string) => void
  saving?: boolean
  /** Leaves out the @ and # lists, for a message to several people. */
  plain?: boolean
  /** On phones Enter starts a new line, as in other phone chats. */
  enterSends?: boolean
  inputRef: RefObject<HTMLTextAreaElement | null>
  tools?: VoiceTools
}

/** Where messages are written, with emoji, files, voice messages, @ for people and # for records. */
export function ChatComposer({
  draft,
  onChange,
  people,
  replyingTo,
  onSend,
  onSendVoice,
  onAddFiles,
  onCancelEdit,
  onSay,
  saving = false,
  plain = false,
  enterSends = true,
  inputRef: input,
  tools = voiceTools,
}: ChatComposerProps) {
  const listId = useId()
  const filePicker = useRef<HTMLInputElement>(null)
  const [caret, setCaret] = useState(draft.text.length)
  /** Where to put the caret once the new text is on screen. */
  const nextCaret = useRef<number>(null)
  const [emojiButton, setEmojiButton] = useState<HTMLElement | null>(null)
  const voice = useVoiceRecorder(tools, onSay)

  // The @ and # lists.
  const [closedAt, setClosedAt] = useState<number | null>(null)
  const [picked, setPicked] = useState({ for: '', index: 0 })
  const looking = plain ? null : lookingFor(draft.text, caret, draft.links)
  const search = looking?.search.trim() ?? ''
  const links = useChatLinks(useDeferredValue(looking?.kind === '#' ? search : null))
  const found: Suggestion[] = !looking
    ? []
    : looking.kind === '#'
      ? (links.data ?? [])
      : people
          .filter((p) => p.name.toLowerCase().startsWith(looking.search.toLowerCase()))
          .map((p) => ({ label: `@${p.name}`, detail: p.role, group: 'People' }))
  const suggestions = looking && closedAt !== looking.at ? found : []
  const lookingKey = looking ? `${looking.at} ${looking.search}` : ''
  const current = Math.min(picked.for === lookingKey ? picked.index : 0, suggestions.length - 1)

  useLayoutEffect(() => {
    if (nextCaret.current === null) return
    input.current?.setSelectionRange(nextCaret.current, nextCaret.current)
    nextCaret.current = null
  }, [draft.text, input])

  function put(text: string, from: number, to: number, more: Partial<Draft> = {}) {
    nextCaret.current = from + text.length
    setCaret(from + text.length)
    onChange({ ...draft, ...more, text: draft.text.slice(0, from) + text + draft.text.slice(to) })
  }

  function pick({ label, to }: Suggestion) {
    if (!looking) return
    const more = to ? { links: [...draft.links.filter((l) => l.label !== label), { label, to }] } : {}
    put(`${label} `, looking.at, caret, more)
    input.current?.focus()
  }

  const canSend = Boolean(draft.text.trim() || draft.files.length) && !saving

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return
    if (suggestions.length) {
      const move = { ArrowDown: 1, ArrowUp: -1 }[event.key]
      if (move) {
        event.preventDefault()
        const index = (current + move + suggestions.length) % suggestions.length
        return setPicked({ for: lookingKey, index })
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault()
        return pick(suggestions[current])
      }
      if (event.key === 'Escape') {
        // Closes only the list, not the chat.
        event.stopPropagation()
        return setClosedAt(looking!.at)
      }
    }
    if (event.key === 'Escape' && draft.editing) {
      event.stopPropagation()
      return onCancelEdit()
    }
    if (event.key !== 'Enter' || event.shiftKey || !enterSends) return
    event.preventDefault()
    if (canSend) onSend()
  }

  const box = {
    border: 1,
    borderColor: 'st.line',
    borderRadius: `${radius.card}px`,
    bgcolor: 'background.paper',
  } as const

  if (voice.state === 'recording')
    return (
      <Frame>
        <Box sx={{ ...box, display: 'flex', alignItems: 'center', gap: 0.5, pl: 1.5, py: 0.5, pr: 0.5 }}>
          <Typography role="status" variant="body2" sx={{ flex: 1 }}>
            Recording…
          </Typography>
          <Tool label="Cancel recording" icon={<CloseIcon />} onClick={voice.discard} />
          <Button autoFocus startIcon={<StopCircleOutlined />} onClick={voice.stop} color="secondary">
            Stop
          </Button>
        </Box>
      </Frame>
    )
  if (voice.state === 'recorded')
    return (
      <Frame>
        <Box sx={{ ...box, display: 'flex', alignItems: 'center', gap: 0.5, p: 0.5 }}>
          <Box
            component="audio"
            src={voice.url}
            controls
            aria-label="Your voice message"
            sx={{ flex: 1, minWidth: 0 }}
          />
          <Tool label="Delete recording" icon={<DeleteOutlined />} onClick={voice.discard} />
          <IconButton
            autoFocus
            aria-label="Send recording"
            title="Send recording"
            color="secondary"
            onClick={() => {
              onSendVoice(voice.file)
              voice.discard()
            }}
          >
            <SendIcon />
          </IconButton>
        </Box>
      </Frame>
    )

  return (
    <Frame>
      {suggestions.length > 0 && (
        <Suggestions id={listId} suggestions={suggestions} current={current} onPick={pick} />
      )}
      <Box sx={{ ...box, '&:focus-within': { borderColor: 'st.accent' } }}>
        {(draft.editing || replyingTo) && (
          <Box
            sx={{ display: 'flex', alignItems: 'center', pl: 1.5, borderBottom: 1, borderColor: 'st.line' }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="caption" component="p" sx={{ m: 0, fontWeight: 600 }}>
                {draft.editing ? 'Editing message' : `Replying to ${replyingTo?.name}`}
              </Typography>
              {!draft.editing && (
                <Typography variant="caption" component="p" color="textSecondary" noWrap sx={{ m: 0 }}>
                  {replyingTo?.text}
                </Typography>
              )}
            </Box>
            <Tool
              label={draft.editing ? 'Cancel editing' : 'Cancel reply'}
              icon={<CloseIcon fontSize="small" />}
              onClick={draft.editing ? onCancelEdit : () => onChange({ ...draft, replyTo: undefined })}
            />
          </Box>
        )}
        {draft.files.length > 0 && (
          <Box
            component="ul"
            aria-label="Files to send"
            sx={{ listStyle: 'none', m: 0, p: 0, maxHeight: 132, overflowY: 'auto' }}
          >
            {draft.files.map((file) => (
              <Box
                component="li"
                key={file.url}
                sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 1.5, typography: 'body2' }}
              >
                <InsertDriveFileOutlined fontSize="small" aria-hidden />
                <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                  {file.name}
                </Box>
                <Box component="span" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                  {formatSize(file.size)}
                </Box>
                <Tool
                  label={`Remove ${file.name}`}
                  icon={<CloseIcon fontSize="small" />}
                  onClick={() => onChange({ ...draft, files: draft.files.filter((f) => f !== file) })}
                />
              </Box>
            ))}
          </Box>
        )}
        <InputBase
          multiline
          fullWidth
          maxRows={5}
          placeholder={plain ? 'Type here...' : 'Type here... @ for people, # for sites'}
          value={draft.text}
          inputRef={input}
          onChange={(event) => {
            setCaret(event.target.selectionStart ?? event.target.value.length)
            setClosedAt(null)
            onChange({ ...draft, text: event.target.value })
          }}
          onSelect={(event) => setCaret((event.target as HTMLTextAreaElement).selectionStart)}
          onKeyDown={onKeyDown}
          slotProps={{
            input: {
              'aria-label': 'Message',
              'aria-autocomplete': 'list',
              'aria-controls': suggestions.length ? listId : undefined,
              'aria-activedescendant': suggestions.length ? `${listId}-${current}` : undefined,
            },
          }}
          sx={{ px: 1.5, pt: 1.25, pb: 0.5 }}
        />
        <Box sx={{ display: 'flex', alignItems: 'center', px: 0.5, pb: 0.5 }}>
          <Tool label="Add an emoji" icon={<EmojiEmotionsOutlined />} onClick={setEmojiButton} />
          {!draft.editing && (
            <>
              <Tool label="Attach files" icon={<AttachFile />} onClick={() => filePicker.current?.click()} />
              <input
                ref={filePicker}
                type="file"
                multiple
                hidden
                accept={fileTypes}
                aria-label="Files"
                onChange={(event) => {
                  onAddFiles([...(event.target.files ?? [])])
                  event.target.value = ''
                }}
              />
              {tools.canRecordVoice() && (
                <Tool label="Record audio" icon={<MicNoneOutlined />} onClick={() => void voice.start()} />
              )}
            </>
          )}
          <Box sx={{ flex: 1 }} />
          {draft.editing ? (
            <Button variant="contained" size="small" onClick={onSend} disabled={!canSend} loading={saving}>
              Save
            </Button>
          ) : (
            <IconButton aria-label="Send" title="Send" color="secondary" onClick={onSend} disabled={!canSend}>
              <SendIcon />
            </IconButton>
          )}
        </Box>
      </Box>
      <EmojiPicker
        anchor={emojiButton}
        label="Add an emoji"
        onPick={(character) => put(character, caret, caret)}
        onClose={() => setEmojiButton(null)}
      />
    </Frame>
  )
}

const Frame = ({ children }: { children: ReactNode }) => (
  <Box sx={{ position: 'relative', p: 1, borderTop: 1, borderColor: 'divider' }}>{children}</Box>
)

interface ToolProps {
  label: string
  icon: ReactNode
  /** Gets the button. */
  onClick: (button: HTMLElement) => void
}

const Tool = ({ label, icon, onClick }: ToolProps) => (
  <IconButton aria-label={label} title={label} onClick={(event) => onClick(event.currentTarget)}>
    {icon}
  </IconButton>
)
