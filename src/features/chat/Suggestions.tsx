import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import { useEffect, useRef } from 'react'
import { layout, shadow } from '../../theme'

export interface Suggestion {
  label: string
  detail: string
  group: string
  /** The page it opens. People have none. */
  to?: string
}

export interface SuggestionsProps {
  id: string
  suggestions: Suggestion[]
  /** The one Enter picks. */
  current: number
  onPick: (suggestion: Suggestion) => void
}

/** The people, or accounts, sites and proposals, that match what is typed after @ or #. */
export function Suggestions({ id, suggestions, current, onPick }: SuggestionsProps) {
  const list = useRef<HTMLDivElement>(null)
  const groups = [...new Set(suggestions.map((s) => s.group))]

  useEffect(() => {
    const option = list.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!option || !list.current) return
    const { scrollTop, clientHeight } = list.current
    if (option.offsetTop < scrollTop) list.current.scrollTop = option.offsetTop
    else if (option.offsetTop + option.offsetHeight > scrollTop + clientHeight)
      list.current.scrollTop = option.offsetTop + option.offsetHeight - clientHeight
  }, [current])

  return (
    <Paper
      ref={list}
      id={id}
      role="listbox"
      aria-label="Suggestions"
      elevation={0}
      sx={{
        position: 'absolute',
        bottom: '100%',
        left: 8,
        right: 8,
        zIndex: 1,
        maxHeight: layout.siteListMaxHeight,
        overflowY: 'auto',
        py: 0.5,
        border: 1,
        borderColor: 'st.line',
        boxShadow: shadow.floating,
      }}
    >
      {groups.map((group) => (
        <Box key={group} role="group" aria-label={group}>
          <Box aria-hidden sx={{ px: 1.5, pt: 1, typography: 'overline', color: 'text.secondary' }}>
            {group}
          </Box>
          {suggestions.map(
            (suggestion, index) =>
              suggestion.group === group && (
                <Box
                  key={suggestion.label}
                  id={`${id}-${index}`}
                  role="option"
                  aria-selected={index === current}
                  // Keeps the keyboard in the message.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onPick(suggestion)}
                  sx={{
                    px: 1.5,
                    py: 0.75,
                    cursor: 'pointer',
                    typography: 'body2',
                    overflowWrap: 'anywhere',
                    '&:hover': { bgcolor: 'st.hover' },
                    '&[aria-selected="true"]': { bgcolor: 'st.selected' },
                  }}
                >
                  <b>{suggestion.label.replace(/^@/, '')}</b>
                  <Box component="span" sx={{ display: 'block', color: 'text.secondary' }}>
                    {suggestion.detail}
                  </Box>
                </Box>
              ),
          )}
        </Box>
      ))}
    </Paper>
  )
}
