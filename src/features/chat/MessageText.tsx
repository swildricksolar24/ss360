import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { Link as RouterLink } from 'react-router'
import type { ChatMessage } from '../../api/types'
import { textParts } from './message'

export interface MessageTextProps {
  message: Pick<ChatMessage, 'text' | 'links'>
  /** The members' names, to pick out "@Leah Quinn". */
  names: readonly string[]
  /** Called when a link opens another page of the portal. */
  onNavigate: () => void
}

/** A message's words, with its records, people and web addresses picked out. */
export function MessageText({ message, names, onNavigate }: MessageTextProps) {
  return (
    <Box component="p" sx={{ m: 0, typography: 'body2', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
      {textParts(message.text, message.links, names).map(({ text, to, href, mention }, index) => {
        if (to)
          return (
            <Link key={index} component={RouterLink} to={to} onClick={onNavigate}>
              {text}
            </Link>
          )
        if (href)
          return (
            <Link key={index} href={href} target="_blank" rel="noreferrer">
              {text}
            </Link>
          )
        if (mention)
          return (
            <Box key={index} component="b" sx={{ color: 'warning.main', fontWeight: 600 }}>
              {text}
            </Box>
          )
        return text
      })}
    </Box>
  )
}
