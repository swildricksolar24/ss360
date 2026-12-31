import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import type { CommissionEntry, OrderDetail } from '../../api/types'
import { PlainTable, StatCard } from '../../components/data'
import { formatCurrency, formatDate } from '../../lib/format'
import { AccountSection } from '../accounts/AccountSection'
import { countsAsPaid } from './countsAsPaid'
import { FactGrid } from './FactGrid'
import { milestones, notNeeded } from './orderPhases'

const total = (entries: CommissionEntry[]) => entries.reduce((sum, e) => sum + e.amount, 0)
const isBackCharge = (entry: CommissionEntry) => entry.type === 'Back Charge'

/** What the order earns, what each half waits on, and what has been paid. */
export function OrderCommissionTab({ detail: { commission, progress } }: { detail: OrderDetail }) {
  if (!commission)
    return (
      <Card sx={{ p: 1.5 }}>
        <Typography variant="h2">No commission yet</Typography>
        <Typography color="textSecondary">
          It shows here once the office has set up the commission for this order.
        </Typography>
      </Card>
    )
  const { payments } = commission
  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
        }}
      >
        <StatCard value={formatCurrency(commission.net)} label="Net commission" />
        <StatCard value={formatCurrency(commission.paid)} label="Paid" />
        <StatCard value={formatCurrency(commission.pending)} label="Pending" />
      </Box>
      <AccountSection title="Price breakdown">
        <FactGrid
          label="Price breakdown"
          facts={[
            ['System Cost', formatCurrency(commission.systemCost)],
            ['Markup', formatCurrency(commission.markup)],
            ['COS', formatCurrency(commission.cos)],
            ['Discount', formatCurrency(commission.discount)],
            ['FC', formatCurrency(commission.financeCost)],
            ['Sales Price', formatCurrency(commission.salesPrice)],
            ['Back Charged', formatCurrency(commission.backCharged)],
          ]}
        />
      </AccountSection>
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
        }}
      >
        {milestones.map(({ id, dates }) => {
          const own = payments.filter((p) => p.appliedTo === id)
          return (
            <AccountSection
              key={id}
              title={`Milestone ${id.slice(1)} (${id})`}
              aside={`Paid ${formatCurrency(total(own.filter(countsAsPaid)))} · Back charged ${formatCurrency(total(own.filter(isBackCharge)))}`}
            >
              <FactGrid
                label={`Milestone ${id.slice(1)} dates`}
                facts={dates.map(([fact, label]) => [
                  label,
                  progress[fact]
                    ? formatDate(progress[fact])
                    : progress[fact.split('.')[0]] === notNeeded
                      ? notNeeded
                      : '--',
                ])}
              />
            </AccountSection>
          )
        })}
      </Box>
      <AccountSection title="Account Summary">
        <PlainTable
          label="Account Summary"
          rows={payments}
          getRowId={(p) => p.id}
          emptyText="Nothing has been paid yet."
          columns={[
            { label: 'Payment Type', render: (p) => p.type },
            { label: 'Amount', align: 'right', render: (p) => formatCurrency(p.amount) },
            { label: 'Applied to', render: (p) => p.appliedTo },
            { label: 'Category', render: (p) => p.category },
            { label: 'Date', noWrap: true, render: (p) => formatDate(p.postedOn) },
            { label: 'Payment method', render: (p) => p.method ?? '--' },
            { label: 'Notes', render: (p) => p.notes || '--' },
          ]}
        />
      </AccountSection>
    </>
  )
}
