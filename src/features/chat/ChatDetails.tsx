import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { Chat } from '../../api/types'
import { ChatFileView } from './ChatFiles'
import { PersonAvatar } from './ChatMessageItem'
import { textParts } from './message'

export interface ChatDetailsProps {
  chat: Chat
  onNavigate: () => void
}

/** Who is in the chat, and everything shared in it, newest first. */
export function ChatDetails({ chat, onNavigate }: ChatDetailsProps) {
  const newest = chat.messages.toReversed()
  const files = newest.flatMap((m) => m.files)
  const media = files.filter((f) => f.kind === 'image' || f.kind === 'video')
  const documents = files.filter((f) => !media.includes(f))
  const all = newest.flatMap((m) => textParts(m.text, m.links, [])).filter((p) => p.to ?? p.href)
  const links = all.filter((link, index) => all.findIndex((l) => l.text === link.text) === index)
  const list = { listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1 } as const

  return (
    <>
      <Section title="Chat Members">
        <Box component="ul" sx={list}>
          {chat.members.map((member) => (
            <Box component="li" key={member.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <PersonAvatar member={member} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle2" component="p" sx={{ m: 0 }}>
                  {member.name}
                </Typography>
                <Typography variant="caption" component="p" color="textSecondary" sx={{ m: 0 }}>
                  {member.role}
                </Typography>
              </Box>
              <Typography variant="caption" color={member.online ? 'secondary' : 'textSecondary'}>
                {member.online ? 'Online' : 'Offline'}
              </Typography>
            </Box>
          ))}
        </Box>
      </Section>
      {media.length > 0 && (
        <Section title="Media">
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            {media.map((file) => (
              <ChatFileView key={file.url} file={file} />
            ))}
          </Box>
        </Section>
      )}
      {links.length > 0 && (
        <Section title="Links">
          <Box component="ul" sx={{ ...list, typography: 'body2', overflowWrap: 'anywhere' }}>
            {links.map(({ text, to, href }) => (
              <li key={text}>
                {to ? (
                  <Link component={RouterLink} to={to} onClick={onNavigate}>
                    {text}
                  </Link>
                ) : (
                  <Link href={href} target="_blank" rel="noreferrer">
                    {text}
                  </Link>
                )}
              </li>
            ))}
          </Box>
        </Section>
      )}
      {documents.length > 0 && (
        <Section title="Documents">
          <Box component="ul" sx={list}>
            {documents.map((file) => (
              <li key={file.url + file.name}>
                <ChatFileView file={file} />
              </li>
            ))}
          </Box>
        </Section>
      )}
    </>
  )
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Box component="section" aria-label={title} sx={{ mb: 3 }}>
    <Typography variant="h3" sx={{ mb: 1.25 }}>
      {title}
    </Typography>
    {children}
  </Box>
)
