import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useOrder } from '../../api/orders'
import { useProposalActions, useSavedProposal } from '../../api/proposals'
import type { SavedProposal } from '../../api/types'
import { useRepPhone } from '../../api/users'
import { QueryState } from '../../components/data'
import { accountPath, orderPath, pendingOrderPath, proposalPath, type OrderTab } from '../../lib/paths'
import { AccountScreen } from '../accounts/AccountScreen'
import { SavedProposalView } from '../proposals/SavedProposalView'
import { isOrderTab } from './orderTabs'
import { OrderView } from './OrderView'

/**
 * /accounts/:accountNumber/orders/:proposalNumber/:tab. An order opens inside its account, as on live,
 * and goes by the number of its proposal.
 */
export function OrderPage() {
  const { accountNumber = '', proposalNumber = '', tab } = useParams()
  return (
    <AccountScreen
      accountNumber={accountNumber}
      tab="orders"
      record={{
        proposalNumber,
        content: (
          <Order
            key={proposalNumber}
            accountNumber={accountNumber}
            proposalNumber={proposalNumber}
            tab={tab}
          />
        ),
      }}
    />
  )
}

interface OrderProps {
  accountNumber: string
  proposalNumber: string
  tab: string | undefined
}

function Order({ accountNumber, proposalNumber, tab }: OrderProps) {
  // Kept here because submitting replaces what was on screen with the submitted order.
  const [submitted, setSubmitted] = useState(false)
  return (
    <>
      <QueryState query={useSavedProposal(proposalNumber)} label="this order">
        {(saved) => {
          if (saved.proposal.accountNumber !== accountNumber)
            return <Navigate to={accountPath(accountNumber, 'orders')} replace />
          // There is no order until a plan is accepted.
          if (!saved.proposal.orderStatus) return <Navigate to={proposalPath(saved.proposal)} replace />
          if (!saved.submittedOn)
            return tab ? (
              <Navigate to={pendingOrderPath(saved.proposal)} replace />
            ) : (
              <Pending saved={saved} onSubmitted={() => setSubmitted(true)} />
            )
          if (!isOrderTab(tab)) return <Navigate to={orderPath(saved.proposal)} replace />
          return <Loaded saved={saved} tab={tab} />
        }}
      </QueryState>
      <Snackbar
        open={submitted}
        autoHideDuration={4000}
        onClose={() => setSubmitted(false)}
        message="Order submitted."
      />
    </>
  )
}

/** An order still to submit: its next step, documents and checklist. */
function Pending({ saved, onSubmitted }: { saved: SavedProposal; onSubmitted: () => void }) {
  const { accountNumber, proposalNumber, siteNumber } = saved.proposal
  const actions = useProposalActions(proposalNumber)
  const repPhone = useRepPhone(saved.proposal.accountRep)
  return (
    <QueryState query={useAccount(accountNumber)} label="this account">
      {({ account, sites }) => {
        const site = sites.find((s) => s.siteNumber === siteNumber)
        if (!site) return <Navigate to={accountPath(accountNumber, 'orders')} replace />
        return (
          <SavedProposalView
            asOrder
            repPhone={repPhone}
            saved={saved}
            account={account}
            site={site}
            actions={{
              ...actions,
              submitOrder: async () => {
                const order = await actions.submitOrder()
                onSubmitted()
                return order
              },
            }}
          />
        )
      }}
    </QueryState>
  )
}

function Loaded({ saved, tab }: { saved: SavedProposal; tab: OrderTab }) {
  const navigate = useNavigate()
  const order = useOrder(saved.proposal.proposalNumber)
  return (
    <QueryState query={order} label="this order">
      {(detail) => (
        <OrderView
          detail={detail}
          saved={saved}
          tab={tab}
          onTab={(next) => void navigate(orderPath(saved.proposal, next))}
          onRefresh={() => order.refetch({ throwOnError: true })}
        />
      )}
    </QueryState>
  )
}
