import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import { useCallback, useId, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import type { NewOrderFix, OrderDetail, OrderReview, OrderStatus, SavedProposal } from '../../api/types'
import { ActionsMenu, PageTabs, useNotYetBuilt } from '../../components/data'
import { formatDate, formatDateTime } from '../../lib/format'
import { accountPath, type OrderTab } from '../../lib/paths'
import { AccountSection } from '../accounts/AccountSection'
import { RecordFooter } from '../accounts/RecordFooter'
import { FactGrid } from './FactGrid'
import { FixList } from './FixList'
import { canAssign, canCancel, canHold, canReview } from './officeRules'
import { OrderChecklistForm, sendBackValue, type ReviewFormState } from './OrderChecklistForm'
import { OrderCommissionTab } from './OrderCommissionTab'
import { OrderOverview, type OrderPaperActions } from './OrderOverview'
import { fixCount, sentBack } from './fixReasons'
import { OrderProject } from './OrderProject'
import { decision } from './orderReview'
import { orderTabsFor } from './orderTabs'
import { SendBackDialog } from './SendBackDialog'
import type { OrderOffice } from './useOrderOffice'

export interface OfficeOrderViewProps {
  detail: OrderDetail
  saved: SavedProposal
  tab: OrderTab
  onTab: (tab: OrderTab) => void
  onRefresh: () => Promise<unknown>
  /** The whole proposal, to read. */
  proposal: ReactNode
  office: OrderOffice
  onSaveReview: (review: OrderReview) => Promise<unknown>
  onSendBack: (review: OrderReview, fixes: NewOrderFix[]) => Promise<unknown>
  customer: string
  actions: OrderPaperActions
}

const savedMessages: Partial<Record<OrderStatus, string>> = {
  Approved: 'Order approved.',
  Rejected: 'Order rejected.',
}

/** Over what the order was sent back for, while that matters: with the dealer, then in again. */
const fixTitles: Partial<Record<OrderStatus, string>> = {
  'Attention Required': 'Sent Back to the Dealer',
  'Under Review': 'Back from the Dealer',
}

/** A submitted order as the office works on it: live's five tabs, and who has it in the footer. */
export function OfficeOrderView({
  detail,
  saved,
  tab,
  onTab,
  onRefresh,
  proposal,
  office,
  onSaveReview,
  onSendBack,
  customer,
  actions,
}: OfficeOrderViewProps) {
  const { order, assignments, stop, review, financed } = detail
  const { orderStatus, accountNumber } = order
  const assigned = assignments.at(-1)
  const formId = useId()
  const [form, setForm] = useState<ReviewFormState>({ dirty: false, saving: false })
  const onState = useCallback((state: ReviewFormState) => setForm(state), [])
  const [done, setDone] = useState<string | null>(null)
  const { show, notice } = useNotYetBuilt()
  const navigate = useNavigate()
  const held = orderStatus === 'Hold'
  const [sending, setSending] = useState(false)
  const sendBack = async (changed: OrderReview, fixes: NewOrderFix[]) => {
    await onSendBack(changed, fixes)
    setDone('Order sent back to the dealer.')
  }
  const fixTitle = order.fixes.length ? fixTitles[orderStatus] : undefined

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1,
        gap: 1.5,
        minWidth: 0,
        mb: 'calc(-1 * var(--page-pad-bottom, 0px))',
      }}
    >
      {stop && (
        <AccountSection title={held ? 'This order is on hold' : 'This order was canceled'}>
          <FactGrid
            label={held ? 'Hold' : 'Cancellation'}
            facts={[
              ['Requested By', stop.by],
              [held ? 'Hold Date' : 'Cancellation Date', formatDateTime(stop.on)],
              ['Reason', stop.reason || 'None given'],
            ]}
          />
        </AccountSection>
      )}
      {fixTitle && (
        <AccountSection title={fixTitle} aside={fixCount(order.fixes)}>
          <FixList fixes={order.fixes} />
        </AccountSection>
      )}
      <PageTabs label="Order" tabs={orderTabsFor('Order Processor Admin')} value={tab} onChange={onTab} />
      {tab === 'overview' && (
        <OrderOverview detail={detail} saved={saved} customer={customer} actions={actions} />
      )}
      {tab === 'proposal' && proposal}
      {tab === 'checklist' && (
        <OrderChecklistForm
          order={order}
          id={formId}
          saved={review}
          financed={financed}
          locked={!canReview(orderStatus)}
          onState={onState}
          onSendBack={sendBack}
          onSave={async (changed) => {
            await onSaveReview(changed)
            const status = decision(changed)
            setDone(
              (status && status !== orderStatus && savedMessages[status]) || 'Processing checklist saved.',
            )
          }}
        />
      )}
      {tab === 'accounting' && <OrderCommissionTab detail={detail} />}
      {tab === 'project' && <OrderProject detail={detail} onRefresh={onRefresh} />}

      <RecordFooter
        label="Order actions"
        factsLabel="Assignment"
        start={
          <Button
            variant="outlined"
            disabled={!canAssign(orderStatus)}
            onClick={() => office.assign([order])}
          >
            Assign To
          </Button>
        }
        facts={[
          ['Assign To', assigned?.to ?? 'Unassigned'],
          ['Assign Date', formatDate(assigned?.on)],
          ['Assign By', assigned?.by ?? '--'],
        ]}
        backTo="/orders"
        backLabel="Go to Orders"
      >
        <Button variant="outlined" disabled={!canCancel(orderStatus)} onClick={() => office.cancel([order])}>
          Cancel
        </Button>
        {held ? (
          <Button variant="outlined" onClick={() => office.unhold([order])}>
            Unhold
          </Button>
        ) : (
          <Button variant="outlined" disabled={!canHold(orderStatus)} onClick={() => office.hold([order])}>
            Hold
          </Button>
        )}
        {/* On the checklist it sends what is filled in there too. */}
        <Button
          variant="outlined"
          disabled={!canReview(orderStatus) || form.saving}
          {...(tab === 'checklist'
            ? { type: 'submit', form: formId, value: sendBackValue }
            : { onClick: () => setSending(true) })}
        >
          Send Back
        </Button>
        {tab === 'proposal' && (
          <ActionsMenu
            label="More"
            fullLabel="More actions"
            actions={[
              { label: 'View History', onSelect: () => office.proposalHistory(order) },
              { label: 'View Design Guidelines', onSelect: () => show('View Design Guidelines') },
              { label: 'View Financing Matrix', onSelect: () => show('View Financing Matrix') },
              {
                label: 'Back to Account',
                onSelect: () => void navigate(accountPath(accountNumber, 'details', order.siteNumber)),
              },
            ]}
          />
        )}
        {/* Off on live too. */}
        {tab === 'accounting' && (
          <Button variant="contained" disabled>
            Add
          </Button>
        )}
        {tab === 'checklist' && (
          <Button
            type="submit"
            form={formId}
            variant="contained"
            disabled={!form.dirty}
            loading={form.saving}
          >
            Save
          </Button>
        )}
      </RecordFooter>

      {sending && (
        <SendBackDialog
          order={order}
          review={review}
          financed={financed}
          onSend={(fixes) => sendBack(sentBack(review), fixes)}
          onClose={() => setSending(false)}
        />
      )}
      <Snackbar
        open={done !== null}
        autoHideDuration={4000}
        onClose={() => setDone(null)}
        message={done}
        // Above the footer.
        sx={{ mb: 8 }}
      />
      {notice}
    </Box>
  )
}
