import Add from '@mui/icons-material/Add'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import type { DashboardData, DashboardFilter, DashboardRow } from '../../api/types'
import {
  RecordList,
  SectionTitle,
  StatCard,
  StatusChip,
  useNotYetBuilt,
  type RecordListItem,
} from '../../components/data'
import { formatCurrency, formatDate } from '../../lib/format'
import { radius } from '../../theme'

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
    hint: 'Accepted proposals with everything in place to submit.',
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
      text: `Order ${r.proposalNumber} has an issue with Documents or Engineering. Fix it so the order can be approved.`,
      action: 'Fix order',
      to: `/accounts/${r.accountNumber}/orders`,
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
        action: 'Send documents',
        to: `/accounts/${r.accountNumber}/proposals`,
        primary: false,
      }
    })
  return [...attention, ...documents]
}

export interface DashboardViewProps {
  data: DashboardData
  /** The signed-in person's first name, for the greeting. */
  firstName?: string
}

/**
 * Dealer home, laid out as Round 12's Home: a greeting, five count cards that pick the list at
 * the bottom, and a "Needs you" list of the things waiting on the dealer.
 */
export function DashboardView({ data, firstName }: DashboardViewProps) {
  const [filter, setFilter] = useState<DashboardFilter>('requiresAttention')
  const { show, notice } = useNotYetBuilt()
  const queue = queues.find((q) => q.id === filter)!
  const needs = needsFrom(data.rows)
  const count = (id: DashboardFilter) => data.rows.filter((r) => r.filters.includes(id)).length

  const items: RecordListItem[] = data.rows
    .filter((r) => r.filters.includes(filter))
    .sort((a, b) => (b.acceptedOn ?? '').localeCompare(a.acceptedOn ?? ''))
    .map((r) => ({
      id: r.proposalNumber,
      title: r.accountName,
      detail: `${r.accountRep} · Agreement ${lower(r.agreement)}, utility packet ${lower(r.utilityPacket)}`,
      meta: r.acceptedOn ? `Accepted ${formatDate(r.acceptedOn)}` : 'Not accepted yet',
      status: <StatusChip label={queue.chip.label} tone={queue.chip.tone} />,
      to: `/accounts/${r.accountNumber}/${filter === 'requiresAttention' || filter === 'readyToSubmit' ? 'orders' : 'proposals'}`,
    }))

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.25, maxWidth: 1100 }}>
      <Box component="section" sx={{ display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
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
        <Button variant="contained" startIcon={<Add />} onClick={() => show('Add Account')}>
          Add Account
        </Button>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(3, minmax(0, 1fr))',
            lg: 'repeat(5, minmax(0, 1fr))',
          },
        }}
      >
        {queues.map((q) => {
          const n = count(q.id)
          return (
            <StatCard
              key={q.id}
              value={n}
              label={q.label}
              tone={q.urgent && n > 0 ? 'warning' : 'default'}
              selected={q.id === filter}
              onClick={() => setFilter(q.id)}
            />
          )
        })}
        <StatCard
          value={formatCurrency(data.commissionsLast30Days)}
          label="Sales commissions, last 30 days"
        />
      </Box>

      <Box
        component="section"
        aria-labelledby="needs-you"
        sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}
      >
        <Box id="needs-you">
          <SectionTitle title="Needs you" aside={needs.length} />
        </Box>
        {needs.length === 0 ? (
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
        ) : (
          needs.map((n) => (
            <Box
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
          ))
        )}
      </Box>

      <Box component="section" sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        <SectionTitle title={queue.label} help={queue.hint} />
        <RecordList label={queue.label} items={items} emptyText={queue.empty} />
      </Box>
      {notice}
    </Box>
  )
}
