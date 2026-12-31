import Box from '@mui/material/Box'
import Collapse from '@mui/material/Collapse'
import Typography from '@mui/material/Typography'
import { useId, type ReactNode } from 'react'

export interface ConditionalFieldProps<T> {
  /** The value of the field this depends on. */
  value: T
  /** When to show: one value, a list of values, or a test. */
  showWhen: T | readonly T[] | ((value: T) => boolean)
  /** Small caps note naming the group, e.g. "Battery details". */
  title?: string
  /** Usually a <FieldGrid> of the extra fields. */
  children: ReactNode
}

function matches<T>(value: T, showWhen: ConditionalFieldProps<T>['showWhen']): boolean {
  if (typeof showWhen === 'function') return (showWhen as (value: T) => boolean)(value)
  if (Array.isArray(showWhen)) return (showWhen as readonly T[]).includes(value)
  return Object.is(showWhen, value)
}

/**
 * Fields that only apply to some answers, e.g. battery details when the system has a battery.
 * Hidden fields are removed from the page (not greyed out), so they are not filled in or sent.
 * Shown fields sit in an indented group with a gray rule, so it is clear they belong to the answer above.
 */
export function ConditionalField<T>({ value, showWhen, title, children }: ConditionalFieldProps<T>) {
  const titleId = useId()
  return (
    <Collapse in={matches(value, showWhen)} unmountOnExit sx={{ gridColumn: '1 / -1' }}>
      <Box
        role="group"
        aria-labelledby={title ? titleId : undefined}
        sx={{
          borderLeft: 2,
          borderColor: 'divider',
          pl: { xs: 1.5, sm: 2 },
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
        }}
      >
        {title && (
          <Typography id={titleId} variant="overline" component="p" color="textSecondary">
            {title}
          </Typography>
        )}
        {children}
      </Box>
    </Collapse>
  )
}
