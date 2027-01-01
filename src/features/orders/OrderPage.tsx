import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import { useOfficeActions, useOrder } from '../../api/orders'
import { useProposalActions, useSavedProposal } from '../../api/proposals'
import type { SavedProposal } from '../../api/types'
import { useRepPhone, useUsers } from '../../api/users'
import { QueryState } from '../../components/data'
import { accountPath, orderPath, pendingOrderPath, proposalPath, type OrderTab } from '../../lib/paths'
import { AccountScreen } from '../accounts/AccountScreen'
import { processesOrders } from '../auth/sampleAccounts'
import { useRole } from '../auth/signedInUser'
import { SavedProposalView } from '../proposals/SavedProposalView'
import { isOrderTab } from './orderTabs'
import { OfficeOrderView } from './OfficeOrderView'
import { OrderFactsCard } from './OrderFactsCard'
import { OrderView } from './OrderView'
import { useOrderOffice } from './useOrderOffice'

/**
 * /accounts/:accountNumber/orders/:proposalNumber/:tab. An order opens inside its account, as on live,
 * and goes by the number of its proposal.
 */
export function OrderPage() {
  const { accountNumber = '', proposalNumber = '', tab } = useParams()
  const forOffice = processesOrders(useRole())
  const submitted = Boolean(useSavedProposal(proposalNumber).data?.submittedOn)
  return (
    <AccountScreen
      accountNumber={accountNumber}
      tab="orders"
      record={{
        proposalNumber,
        card: forOffice && submitted ? <FactsCard {...{ accountNumber, proposalNumber }} /> : undefined,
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
  const role = useRole()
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
          // The same tab goes by another name for the other role.
          const known = processesOrders(role) ? 'accounting' : 'commission'
          if (!isOrderTab(tab, role))
            return (
              <Navigate
                to={orderPath(
                  saved.proposal,
                  tab === 'commission' || tab === 'accounting' ? known : undefined,
                )}
                replace
              />
            )
          return processesOrders(role) ? (
            <OfficeLoaded saved={saved} tab={tab} />
          ) : (
            <Loaded saved={saved} tab={tab} onSubmitted={() => setSubmitted(true)} />
          )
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

/** An order still to submit: what was accepted, and the steps to send it in. */
function Pending({ saved, onSubmitted }: { saved: SavedProposal; onSubmitted: () => void }) {
  const { accountNumber, proposalNumber, siteNumber } = saved.proposal
  const actions = useProposalActions(proposalNumber)
  const repPhone = useRepPhone(saved.proposal.accountRep)
  const role = useRole()
  const { office, windows } = useOrderOffice()
  return (
    <>
      <QueryState query={useAccount(accountNumber)} label="this account">
        {({ account, sites }) => {
          const site = sites.find((s) => s.siteNumber === siteNumber)
          if (!site) return <Navigate to={accountPath(accountNumber, 'orders')} replace />
          return (
            <SavedProposalView
              asOrder
              office={
                role === 'Dealer'
                  ? undefined
                  : {
                      onHistory: () => office.proposalHistory(saved.proposal),
                      isDrm: role === 'DRM',
                    }
              }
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
      {windows}
    </>
  )
}

interface LoadedProps {
  saved: SavedProposal
  tab: OrderTab
  onSubmitted: () => void
}

function Loaded({ saved, tab, onSubmitted }: LoadedProps) {
  const navigate = useNavigate()
  const { accountNumber, proposalNumber } = saved.proposal
  const order = useOrder(proposalNumber)
  const actions = useProposalActions(proposalNumber)
  const customer = useAccount(accountNumber).data?.account.name ?? ''
  return (
    <QueryState query={order} label="this order">
      {(detail) => (
        <OrderView
          detail={detail}
          saved={saved}
          tab={tab}
          onTab={(next) => void navigate(orderPath(saved.proposal, next))}
          onRefresh={() => order.refetch({ throwOnError: true })}
          customer={customer}
          actions={actions}
          onSubmitted={onSubmitted}
        />
      )}
    </QueryState>
  )
}

/** In place of the account's own card, as on live. */
function FactsCard({ accountNumber, proposalNumber }: { accountNumber: string; proposalNumber: string }) {
  const account = useAccount(accountNumber).data?.account
  const users = useUsers().data
  const order = useOrder(proposalNumber)
  if (!account) return null
  return (
    <QueryState query={order} label="this order">
      {(detail) => (
        <OrderFactsCard
          account={account}
          detail={detail}
          rep={users?.find((u) => u.name === account.accountRep)}
        />
      )}
    </QueryState>
  )
}

function OfficeLoaded({ saved, tab }: { saved: SavedProposal; tab: OrderTab }) {
  const { accountNumber, proposalNumber, siteNumber } = saved.proposal
  const navigate = useNavigate()
  const order = useOrder(proposalNumber)
  const actions = useProposalActions(proposalNumber)
  const { saveReview, sendBack } = useOfficeActions()
  const { office, windows } = useOrderOffice()
  const { data: account } = useAccount(accountNumber)
  const site = account?.sites.find((s) => s.siteNumber === siteNumber)
  return (
    <>
      <QueryState query={order} label="this order">
        {(detail) => (
          <OfficeOrderView
            detail={detail}
            saved={saved}
            tab={tab}
            onTab={(next) => void navigate(orderPath(saved.proposal, next))}
            onRefresh={() => order.refetch({ throwOnError: true })}
            office={office}
            onSaveReview={(review) => saveReview(proposalNumber, review)}
            onSendBack={(review, fixes) => sendBack(proposalNumber, review, fixes)}
            customer={account?.account.name ?? ''}
            actions={actions}
            proposal={
              account &&
              site && (
                <SavedProposalView
                  readOnly
                  saved={saved}
                  account={account.account}
                  site={site}
                  actions={actions}
                />
              )
            }
          />
        )}
      </QueryState>
      {windows}
    </>
  )
}
