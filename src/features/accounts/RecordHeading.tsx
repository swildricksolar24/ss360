import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { StatusChip } from '../../components/data'

export interface RecordHeadingProps {
  title: string
  status: string
  /** A line under the title, e.g. the record's number. */
  detail?: string
  actions: ReactNode
}

/** Which of the account's proposals or orders is open, under the account's own card. */
export function RecordHeading({ title, status, detail, actions }: RecordHeadingProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 0.5 }}>
          <Typography variant="h2">{title}</Typography>
          <StatusChip label={status} />
        </Box>
        {detail && (
          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
            {detail}
          </Typography>
        )}
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{actions}</Box>
    </Box>
  )
}
