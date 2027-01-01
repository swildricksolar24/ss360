import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { DashboardData, DashboardFilter, DashboardRow } from '../../api/types'
import {
  RecordList,
  SectionTitle,
  StatCard,
  statGridSx,
  StatusChip,
  type RecordListItem,
} from '../../components/data'
import { formatCurrency, formatDate } from '../../lib/format'
import { radius } from '../../theme'
import { orderPath, proposalPath } from '../../lib/paths'

interface Queue {
  id: DashboardFilter
  label: string
  hint: string
  /** Counts as work waiting on the dealer: orange when it isn't empty. */
  urgent: boolean
  chip: { label: string; tone: 'warning' | 'success' | 'info' }
  empty: string
}

/** The dashboard cards, in Round 12's order: the most urgent first. */
const queues: Queue[] = [
  {
    id: 'requiresAttention',
    label: 'Order submitted, requires attention',
    hint: 'There is an issue with either Documents or Engineering that requires your attention before the order can be approved.',
    urgent: true,
    chip: { label: 'Requires attention', tone: 'warning' },
    empty: 'Nothing needs attention.',
  },
  {
    id: 'documentsNotSent',
    label: 'Documents not sent',
    hint: 'Either the Installation Agreement or Utility Packet has not been sent for an Accepted Proposal.',
    urgent: true,
    chip: { label: 'Send documents', tone: 'warning' },
    empty: 'All documents have gone out.',
  },
  {
    id: 'readyToSubmit',
    label: 'Orders ready to submit',
    hint: 'Accepted proposals whose order has not been submitted. The documents can be sent before or after.',
    urgent: false,
    chip: { label: 'Ready to submit', tone: 'success' },
    empty: 'No orders are ready to submit.',
  },
  {
    id: 'manualAccept',
    label: 'Proposals must be manually accepted',
    hint: 'These proposals were sent to the customer and must be accepted by hand.',
    urgent: false,
    chip: { label: 'Accept by hand', tone: 'info' },
    empty: 'Nothing to accept manually.',
  },
]

const lower = (s: string) => s.toLowerCase()

function partOfDay(now = new Date()) {
  const h = now.getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

interface Need {
  id: string
  kind: string
  title: string
  text: string
  action: string
  to: string
  primary: boolean
}

/** One task card per order that needs attention, then per accepted proposal missing documents. */
function needsFrom(rows: DashboardRow[]): Need[] {
  const attention = rows
    .filter((r) => r.filters.includes('requiresAttention'))
    .map((r) => ({
      id: `a-${r.proposalNumber}`,
      kind: 'Requires attention',
      title: `Fix the order for ${r.accountName}`,
      text: r.toFix.length
        ? `${r.toFix.join('. ')}.`
        : `Everything on order ${r.proposalNumber} is fixed. Submit it again so it can be approved.`,
      action: 'Fix Order',
      to: orderPath(r),
      primary: true,
    }))
  const documents = rows
    .filter((r) => r.filters.includes('documentsNotSent'))
    .map((r) => {
      const missing = [
        r.agreement === 'Not Sent' && 'installation agreement',
        r.utilityPacket === 'Not Sent' && 'utility packet',
      ].filter(Boolean)
      return {
        id: `d-${r.proposalNumber}`,
        kind: 'Documents not sent',
        title: `Send documents to ${r.accountName}`,
        text: `Proposal accepted ${formatDate(r.acceptedOn)}. The ${missing.join(' and ')} ${
          missing.length > 1 ? 'have' : 'has'
        } not gone out.`,
        action: 'Send Documents',
        to: proposalPath(r),
        primary: false,
      }
    })
  return [...attention, ...documents]
}

export interface DashboardViewProps {
  data: DashboardData
  /** The signed-in person's first name, for the greeting. */
  firstName?: string
  /** Buttons beside the greeting. */
  actions?: ReactNode
}

/** What the list under the cards shows: the "Needs you" tasks, or one card's queue. */
type Pick = 'needs' | DashboardFilter

/** Six cards: "Needs you", the four queues and commissions. Three to a row, all six on a wide screen. */
const cardGridSx = {
  ...statGridSx,
  gridTemplateColumns: {
    ...statGridSx.gridTemplateColumns,
    lg: 'repeat(3, minmax(0, 1fr))',
    xl: 'repeat(6, minmax(0, 1fr))',
  },
}

const needsHint =
  'Orders that need fixing and accepted proposals whose documents have not gone out, with a button for each.'

/** The "Needs you" tasks as cards, each with the button that does it. */
function NeedsList({ needs }: { needs: Need[] }) {
  if (needs.length === 0)
    return (
      <Box
        sx={{
          p: 2.25,
          textAlign: 'center',
          color: 'text.secondary',
          border: 1,
          borderStyle: 'dashed',
          borderColor: 'divider',
          borderRadius: `${radius.card}px`,
          bgcolor: 'background.paper',
        }}
      >
        Nothing needs you right now.
      </Box>
    )
  return (
    <Box
      component="ul"
      aria-label="Needs you"
      sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1.25 }}
    >
      {needs.map((n) => (
        <Box
          component="li"
          key={n.id}
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px 16px',
            px: 2,
            py: 1.75,
            bgcolor: 'background.paper',
            border: 1,
            borderColor: n.primary ? 'st.warnLine' : 'divider',
            borderRadius: `${radius.card}px`,
          }}
        >
          <Box sx={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <Box>
              <StatusChip label={n.kind} tone="warning" />
            </Box>
            <Typography variant="h3">{n.title}</Typography>
            <Typography variant="body2" sx={{ color: 'st.soft' }}>
              {n.text}
            </Typography>
          </Box>
          <Button component={RouterLink} to={n.to} variant={n.primary ? 'contained' : 'outlined'}>
            {n.action}
          </Button>
        </Box>
      ))}
    </Box>
  )
}

/**
 * Dealer home, laid out as Round 12's Home: a greeting, then count cards that pick the list under
 * them. The first card, "Needs you", is picked to start and lists the things waiting on the
 * dealer, each with a button to do it.
 */
export function DashboardView({ data, firstName, actions }: DashboardViewProps) {
  const [pick, setPick] = useState<Pick>('needs')
  const queue = queues.find((q) => q.id === pick)
  const needs = needsFrom(data.rows)
  const inQueue = (id: DashboardFilter) => data.rows.filter((r) => r.filters.includes(id))
  /** Under each card's number: when the oldest in it was accepted, when its rows have a date. */
  const note = (rows: DashboardRow[]) => {
    if (rows.length === 0) return 'Nothing waiting'
    const oldest = rows
      .map((r) => r.acceptedOn)
      .filter((d) => d !== null)
      .sort()[0]
    return oldest ? `Oldest accepted ${formatDate(oldest)}` : undefined
  }
  const toFix = needs.filter((n) => n.primary).length
  const needsNote =
    needs.length === 0 ? 'Nothing waiting' : `${toFix} to fix, ${needs.length - toFix} to send`

  const items: RecordListItem[] = queue
    ? data.rows
        .filter((r) => r.filters.includes(queue.id))
        .sort((a, b) => (b.acceptedOn ?? '').localeCompare(a.acceptedOn ?? ''))
        .map((r) => ({
          id: r.proposalNumber,
          title: r.accountName,
          detail: `${r.accountRep} · Agreement ${lower(r.agreement)}, utility packet ${lower(r.utilityPacket)}`,
          meta: r.acceptedOn ? `Accepted ${formatDate(r.acceptedOn)}` : 'Not accepted yet',
          status: <StatusChip label={queue.chip.label} tone={queue.chip.tone} />,
          // What to fix is on the order.
          to: queue.id === 'requiresAttention' ? orderPath(r) : proposalPath(r),
        }))
    : []

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box component="section" sx={{ display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 240 }}>
          <Typography variant="h1">
            {partOfDay()}
            {firstName ? `, ${firstName}` : ''}
          </Typography>
          <Typography sx={{ color: 'st.soft', mt: 0.5 }}>
            {needs.length === 0
              ? 'Nothing needs you today.'
              : needs.length === 1
                ? 'One thing needs you today.'
                : `${needs.length} things need you today.`}
          </Typography>
        </Box>
        {actions}
      </Box>

      <Box sx={cardGridSx}>
        <StatCard
          value={needs.length}
          label="Needs you"
          note={needsNote}
          tone={needs.length > 0 ? 'warning' : 'default'}
          selected={pick === 'needs'}
          onClick={() => setPick('needs')}
        />
        {queues.map((q) => {
          const rows = inQueue(q.id)
          const n = rows.length
          return (
            <StatCard
              key={q.id}
              value={n}
              label={q.label}
              note={note(rows)}
              tone={q.urgent && n > 0 ? 'warning' : 'default'}
              selected={q.id === pick}
              onClick={() => setPick(q.id)}
            />
          )
        })}
        <StatCard
          value={formatCurrency(data.commissionsLast30Days)}
          label="Sales commissions, last 30 days"
        />
      </Box>

      <Box component="section" sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        {queue ? (
          <>
            <SectionTitle title={queue.label} help={queue.hint} />
            <RecordList label={queue.label} items={items} emptyText={queue.empty} />
          </>
        ) : (
          <>
            <SectionTitle title="Needs you" aside={needs.length} help={needsHint} />
            <NeedsList needs={needs} />
          </>
        )}
      </Box>
    </Box>
  )
}
