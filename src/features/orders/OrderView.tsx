import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router'
import type { OrderDetail, SavedProposal } from '../../api/types'
import { PageTabs, StatusChip } from '../../components/data'
import { proposalPath, type OrderTab } from '../../lib/paths'
import { OrderChecklist } from './OrderChecklist'
import { OrderCommissionTab } from './OrderCommissionTab'
import { OrderHeading } from './OrderHeading'
import { OrderOverview } from './OrderOverview'
import { OrderProject } from './OrderProject'
import { orderTabsFor } from './orderTabs'

export interface OrderViewProps {
  detail: OrderDetail
  saved: SavedProposal
  tab: OrderTab
  onTab: (tab: OrderTab) => void
  onRefresh: () => Promise<unknown>
}

/**
 * A submitted order, inside its account under Orders: which one it is, then live's four tabs. Everything
 * is to read: changes are made on the proposal, which a card points to when the order needs them.
 */
export function OrderView({ detail, saved, tab, onTab, onRefresh }: OrderViewProps) {
  const { order } = detail
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, lg: 3 }, minWidth: 0 }}>
      <OrderHeading order={order} />
      {order.orderStatus === 'Attention Required' && (
        <Card
          component="section"
          aria-label="Next step"
          sx={{
            p: { xs: 2, sm: 3 },
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box sx={{ flex: '1 1 280px', display: 'grid', justifyItems: 'start', gap: 0.5 }}>
            <StatusChip label="Needs you" tone="warning" />
            <Typography variant="h2" sx={{ mt: 0.5 }}>
              The order needs changes
            </Typography>
            <Typography color="textSecondary">
              Fix what was flagged on the proposal, then submit the order again.
            </Typography>
          </Box>
          <Button variant="contained" component={RouterLink} to={proposalPath(order)}>
            Fix Order
          </Button>
        </Card>
      )}
      <PageTabs label="Order" tabs={orderTabsFor('Dealer')} value={tab} onChange={onTab} />
      {tab === 'commission' && <OrderCommissionTab detail={detail} />}
      {tab === 'overview' && <OrderOverview detail={detail} saved={saved} />}
      {tab === 'checklist' && <OrderChecklist review={detail.review} financed={detail.financed} />}
      {tab === 'project' && <OrderProject detail={detail} onRefresh={onRefresh} />}
    </Box>
  )
}
