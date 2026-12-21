import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'

export interface QueryStateProps<T> {
  query: UseQueryResult<T>
  /** What is loading, e.g. "accounts". Used in the loading and error messages. */
  label: string
  children: (data: T) => ReactNode
}

/** Shows a spinner while data loads, an error with "Try again" if it fails, then the page. */
export function QueryState<T>({ query, label, children }: QueryStateProps<T>) {
  if (query.isPending) {
    return (
      <Box role="status" sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
        <CircularProgress color="secondary" aria-label={`Loading ${label}`} />
      </Box>
    )
  }
  if (query.isError) {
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
