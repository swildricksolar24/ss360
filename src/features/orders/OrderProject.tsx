import ExpandMore from '@mui/icons-material/ExpandMore'
import Refresh from '@mui/icons-material/Refresh'
import Accordion from '@mui/material/Accordion'
import AccordionDetails from '@mui/material/AccordionDetails'
import AccordionSummary from '@mui/material/AccordionSummary'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { OrderDetail } from '../../api/types'
import { StatusChip, StepTimeline, stepStates } from '../../components/data'
import { formatDate } from '../../lib/format'
import { layout } from '../../theme'
import { FactGrid } from './FactGrid'
import {
  notNeeded,
  orderPhases,
  phaseCount,
  statusOf,
  type OrderProgress,
  type OrderTask,
} from './orderPhases'

/** Facts are dates, or an answer such as "Yes". */
const shown = (value: string | undefined) =>
  value && /^\d{4}-\d\d-\d\dT/.test(value) ? formatDate(value) : (value ?? '--')

const underWay = ['In Progress', 'Scheduled']
const opens = (progress: OrderProgress, task: OrderTask) =>
  task.facts.length > 0 && statusOf(progress, task) !== notNeeded
const allTasks = orderPhases.flatMap((p) => p.tasks)

export interface OrderProjectProps {
  detail: OrderDetail
  onRefresh: () => Promise<unknown>
}

/** How far along the order is: four phases, each with its tasks. A task opens to its dates. */
export function OrderProject({ detail, onRefresh }: OrderProjectProps) {
  const { progress, stage, projectNumber, agreementNumber } = detail
  const canOpen = allTasks.filter((t) => opens(progress, t)).map((t) => t.id)
  const [open, setOpen] = useState(() =>
    allTasks.filter((t) => opens(progress, t) && underWay.includes(statusOf(progress, t))).map((t) => t.id),
  )
  const [refreshing, setRefreshing] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const stageChip = <StatusChip label={stage} tone={stage === 'Completed' ? 'success' : 'info'} />
  const everything = canOpen.every((id) => open.includes(id))
  const counts = orderPhases.map((phase) => phaseCount(phase, progress))
  const states = stepStates(counts)

  async function refresh() {
    setRefreshing(true)
    try {
      await onRefresh()
      setDone('The order is up to date.')
    } catch {
      setDone("Couldn't refresh the order. Check your connection and try again.")
    }
    setRefreshing(false)
  }

  return (
    <>
      <Card sx={{ p: { xs: 2, sm: 3 }, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        <Box sx={{ flex: '1 1 300px', minWidth: 0 }}>
          <FactGrid
            label="Project"
            facts={[
              ['Current Stage', stageChip],
              ['Project #', projectNumber],
              ['Agreement #', agreementNumber ?? '--'],
            ]}
          />
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
          <Button variant="outlined" onClick={() => setOpen(everything ? [] : canOpen)}>
            {everything ? 'Hide all dates' : 'Show all dates'}
          </Button>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            loading={refreshing}
            loadingPosition="start"
            onClick={() => void refresh()}
          >
            Refresh
          </Button>
        </Box>
      </Card>
      <Card sx={{ p: { xs: 2, sm: 3 } }}>
        <StepTimeline
          label="Order progress"
          steps={orderPhases.map((phase, i) => ({
            title: phase.title,
            meta: `${counts[i].done} of ${counts[i].needed} done`,
            state: states[i],
          }))}
        />
      </Card>
      <Box
        sx={{
          display: 'grid',
          alignItems: 'start',
          gap: 2,
          gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${layout.phaseMinWidth}px), 1fr))`,
        }}
      >
        {orderPhases.map((phase, i) => {
          const { done: finished, needed } = counts[i]
          const headingId = `phase-${i + 1}`
          return (
            <Card key={phase.title} component="section" aria-labelledby={headingId}>
              <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
                <Typography variant="body2" color="textSecondary">
                  Phase {i + 1} · {finished} of {needed} done
                </Typography>
                <Typography id={headingId} variant="h2">
                  {phase.title}
                </Typography>
              </Box>
              {phase.tasks.map((task) => (
                <Task
                  key={task.id}
                  task={task}
                  progress={progress}
                  open={open.includes(task.id)}
                  onToggle={(on) => setOpen(on ? [...open, task.id] : open.filter((id) => id !== task.id))}
                />
              ))}
            </Card>
          )
        })}
      </Box>
      <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
    </>
  )
}

interface TaskProps {
  task: OrderTask
  progress: OrderProgress
  open: boolean
  onToggle: (open: boolean) => void
}

const rowSx = { '&:not(:last-child)': { borderBottom: 1, borderColor: 'divider' } }

function Task({ task, progress, open, onToggle }: TaskProps) {
  const status = statusOf(progress, task)
  const title = (
    <Box
      component="span"
      sx={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        columnGap: 1,
        rowGap: 0.5,
      }}
    >
      <Box component="span" sx={{ typography: 'h3' }}>
        {task.title}
      </Box>
      <StatusChip label={status} />
    </Box>
  )
  if (!opens(progress, task))
    return (
      <Box
        component="h3"
        // The space on the right is where the others have their arrow.
        sx={{ ...rowSx, m: 0, pl: 2, pr: 4.25, minHeight: 56, display: 'flex', alignItems: 'center' }}
      >
        {title}
      </Box>
    )
  return (
    <Accordion
      disableGutters
      square
      elevation={0}
      expanded={open}
      onChange={(_, on) => onToggle(on)}
      slotProps={{ transition: { unmountOnExit: true } }}
      sx={{ ...rowSx, bgcolor: 'transparent', '&::before': { display: 'none' } }}
    >
      <AccordionSummary
        id={`task-${task.id}`}
        aria-controls={`task-${task.id}-dates`}
        expandIcon={<ExpandMore fontSize="small" />}
        sx={{ pl: 2, pr: 1.25, minHeight: 56, '& .MuiAccordionSummary-content': { my: 1, mr: 0.5 } }}
      >
        {title}
      </AccordionSummary>
      <AccordionDetails sx={{ px: 2, pt: 0, pb: 2 }}>
        <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1 }}>
          {task.facts.map(([id, label]) => (
            <Box
              key={id}
              sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, typography: 'body2' }}
            >
              <Box component="dt" sx={{ color: 'text.secondary' }}>
                {label}
              </Box>
              <Box
                component="dd"
                sx={{ m: 0, flexShrink: 0, maxWidth: '60%', textAlign: 'right', fontWeight: 600 }}
              >
                {shown(progress[`${task.id}.${id}`])}
              </Box>
            </Box>
          ))}
        </Box>
      </AccordionDetails>
    </Accordion>
  )
}
