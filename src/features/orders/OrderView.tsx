import Box from '@mui/material/Box'
import { useState } from 'react'
import type { ProposalActions } from '../../api/proposals'
import type { OrderDetail, SavedProposal } from '../../api/types'
import { PageTabs } from '../../components/data'
import type { OrderTab } from '../../lib/paths'
import { CancelProposalDialog } from '../proposals/PlanWindows'
import { isSentBack } from '../proposals/savedProposal'
import { SubmitOrderDialog } from '../proposals/SubmitOrderDialog'
import { OrderChecklist } from './OrderChecklist'
import { OrderCommissionTab } from './OrderCommissionTab'
import { OrderFixes, type OrderFixActions } from './OrderFixes'
import { OrderHeading } from './OrderHeading'
import { OrderOverview, type OrderPaperActions } from './OrderOverview'
import { OrderProject } from './OrderProject'
import { orderTabsFor } from './orderTabs'

export interface OrderViewProps {
  detail: OrderDetail
  saved: SavedProposal
  tab: OrderTab
  onTab: (tab: OrderTab) => void
  onRefresh: () => Promise<unknown>
  customer: string
  actions: OrderPaperActions & OrderFixActions & Pick<ProposalActions, 'cancel' | 'submitOrder'>
  /** Once one that was sent back is in again. */
  onSubmitted?: () => void
}

/**
 * A submitted order, inside its account under Orders: which one it is, then live's four tabs. Files
 * and notes can be added here. One the office sent back starts with what to fix, and is submitted again here.
 */
export function OrderView({
  detail,
  saved,
  tab,
  onTab,
  onRefresh,
  customer,
  actions,
  onSubmitted,
}: OrderViewProps) {
  const { order } = detail
  const [asking, setAsking] = useState<'cancel' | 'submit' | null>(null)
  const close = () => setAsking(null)
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
      <OrderHeading order={order} onCancel={() => setAsking('cancel')} />
      {isSentBack(saved.proposal) && (
        <OrderFixes
          saved={saved}
          customer={customer}
          actions={actions}
          onSubmit={() => setAsking('submit')}
        />
      )}
      <PageTabs label="Order" tabs={orderTabsFor('Dealer')} value={tab} onChange={onTab} />
      {tab === 'commission' && <OrderCommissionTab detail={detail} />}
      {tab === 'overview' && (
        <OrderOverview detail={detail} saved={saved} customer={customer} actions={actions} />
      )}
      {tab === 'checklist' && <OrderChecklist review={detail.review} financed={detail.financed} />}
      {tab === 'project' && <OrderProject detail={detail} onRefresh={onRefresh} />}
      {asking === 'cancel' && (
        <CancelProposalDialog proposal={saved.proposal} onCancel={actions.cancel} onClose={close} />
      )}
      {asking === 'submit' && (
        <SubmitOrderDialog
          saved={saved}
          onSubmit={async () => {
            await actions.submitOrder()
            onSubmitted?.()
          }}
          onClose={close}
        />
      )}
    </Box>
  )
}
