import Check from '@mui/icons-material/Check'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { size, textStyle } from '../../theme'
import type { StepState } from './stepStates'

export interface TimelineStep {
  title: string
  /** A line under the title, e.g. "3 of 4 done". */
  meta?: string
  state: StepState
}

export interface StepTimelineProps {
  /** Names the list for screen readers, e.g. "Order progress". */
  label: string
  steps: TimelineStep[]
}

const stateText: Record<StepState, string> = { done: 'Done', current: 'In progress', upcoming: 'Not started' }

/**
 * Where something stands, step by step, from House Cue's timeline: a filled green check for each
 * step done, a green ring on the one under way, grey rings after. Side by side on a wide screen,
 * stacked on a phone.
 */
export function StepTimeline({ label, steps }: StepTimelineProps) {
  return (
    <Box
      component="ol"
      aria-label={label}
      sx={{
        m: 0,
        p: 0,
        listStyle: 'none',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        gap: { xs: 1.5, sm: 0 },
      }}
    >
      {steps.map((step, i) => {
        const done = step.state === 'done'
        const current = step.state === 'current'
        const last = i === steps.length - 1
        return (
          <Box
            component="li"
            key={step.title}
            aria-current={current ? 'step' : undefined}
            sx={{
              flex: 1,
              minWidth: 0,
              position: 'relative',
              display: 'flex',
              flexDirection: { xs: 'row', sm: 'column' },
              alignItems: 'flex-start',
              gap: 1,
              pr: { sm: 2 },
            }}
          >
            {/* The line to the next step: green once this one is done. */}
            {!last && (
              <Box
                aria-hidden
                sx={{
                  position: 'absolute',
                  bgcolor: done ? 'secondary.main' : 'divider',
                  top: { xs: size.timelineMarker, sm: size.timelineMarker / 2 },
                  left: { xs: size.timelineMarker / 2, sm: size.timelineMarker + 8 },
                  right: { sm: 8 },
                  bottom: { xs: -12, sm: 'auto' },
                  width: { xs: 2, sm: 'auto' },
                  height: { xs: 'auto', sm: 2 },
                  transform: { xs: 'translateX(-1px)', sm: 'translateY(-1px)' },
                }}
              />
            )}
            <Box
              aria-hidden
              sx={{
                flexShrink: 0,
                width: size.timelineMarker,
                height: size.timelineMarker,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                border: 2,
                borderColor: done || current ? 'secondary.main' : 'divider',
                bgcolor: done ? 'secondary.main' : 'background.paper',
                color: 'background.paper',
              }}
            >
              {done && <Check sx={{ fontSize: size.timelineMarker - 8 }} />}
              {current && (
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'secondary.main' }} />
              )}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                component="span"
                sx={{
                  ...textStyle.label,
                  display: 'block',
                  color: step.state === 'upcoming' ? 'text.secondary' : 'text.primary',
                }}
              >
                {step.title}
                <Box
                  component="span"
                  sx={{
                    position: 'absolute',
                    width: 1,
                    height: 1,
                    overflow: 'hidden',
                    clip: 'rect(0 0 0 0)',
                  }}
                >
                  , {stateText[step.state]}
                </Box>
              </Typography>
              {step.meta && (
                <Typography
                  component="span"
                  sx={{ ...textStyle.tiny, display: 'block', color: 'text.secondary' }}
                >
                  {step.meta}
                </Typography>
              )}
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}
