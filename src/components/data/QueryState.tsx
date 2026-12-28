import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Skeleton from '@mui/material/Skeleton'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { radius, size } from '../../theme'

/** No shimmer for those who'd rather nothing moved. */
const skeletonSx = {
  borderRadius: `${radius.card}px`,
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
}

export interface QueryStateProps<T> {
  query: UseQueryResult<T>
  /** What is loading, e.g. "accounts". Used in the loading and error messages. */
  label: string
  children: (data: T) => ReactNode
}

/**
 * Shows grey shapes where the content will be while data loads (House Cue's loading placeholders,
 * steadier than a spinner), an error with "Try again" if it fails, then the page.
 */
export function QueryState<T>({ query, label, children }: QueryStateProps<T>) {
  if (query.isPending) {
    return (
      <Box
        role="status"
        aria-label={`Loading ${label}`}
        sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}
      >
        {/* A heading, then rows. */}
        <Skeleton variant="rounded" width="40%" height={size.control} sx={skeletonSx} />
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} variant="rounded" height={size.tableRowTwoLines} sx={skeletonSx} />
        ))}
      </Box>
    )
  }
  // Only when there is nothing to show: a failed refresh keeps what was already there.
  if (query.isLoadingError) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" onClick={() => void query.refetch()}>
            Try again
          </Button>
        }
      >
        Couldn't load {label}. Check your connection and try again.
      </Alert>
    )
  }
  return <>{children(query.data)}</>
}
