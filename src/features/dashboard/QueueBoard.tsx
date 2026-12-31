import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Fragment, useState, type ReactNode } from 'react'
import { PageHeader, SectionTitle, StatCard, statGridSx } from '../../components/data'

export interface Queue {
  id: string
  label: string
  description: string
  /** On the card: how many there are, or what they come to. */
  value: string | number
  table: ReactNode
}

export interface QueueBoardProps {
  /** The search box above the cards. */
  search: ReactNode
  /** The first is shown to start with. */
  queues: Queue[]
}

/** A dashboard of cards, each with its own list. Picking a card shows its list below. */
export function QueueBoard({ search, queues }: QueueBoardProps) {
  const [picked, setPicked] = useState(queues[0].id)
  const queue = queues.find((q) => q.id === picked)!
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <PageHeader title="Dashboard" />
      {search}
      <Box sx={statGridSx}>
        {queues.map((q) => (
          <StatCard
            key={q.id}
            value={q.value}
            label={q.label}
            selected={q.id === picked}
            onClick={() => setPicked(q.id)}
          />
        ))}
      </Box>
      <Box component="section" sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Box>
          <SectionTitle title={queue.label} />
          <Typography color="textSecondary" sx={{ mt: 0.5 }}>
            {queue.description}
          </Typography>
        </Box>
        <Fragment key={picked}>{queue.table}</Fragment>
      </Box>
    </Box>
  )
}
