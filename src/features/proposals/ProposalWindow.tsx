import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useNavigate } from 'react-router'
import { useProposalActions, useSavedProposal } from '../../api/proposals'
import type { ProposalDocument, SavedProposal } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import { pendingOrderPath } from '../../lib/paths'
import { canSubmitOrder, documentNames } from './savedProposal'

export type OpenWindow = { proposalNumber: string } & (
  { what: 'send'; document: ProposalDocument } | { what: 'submit' | 'accept' | 'cancel' }
)

interface ProposalWindowProps {
  open: OpenWindow
  onDone: (message: string) => void
  onClose: () => void
}

/** Asks once the proposal is here, because what to ask depends on it. */
export function ProposalWindow({ open, onDone, onClose }: ProposalWindowProps) {
  const { proposalNumber } = open
  const query = useSavedProposal(proposalNumber)
  const actions = useProposalActions(proposalNumber)
  const saved = query.data
  if (!saved)
    return (
      <Snackbar
        open={query.isError}
        autoHideDuration={4000}
        onClose={onClose}
        message="Couldn't load the proposal. Check your connection and try again."
      />
    )
  const finish = async (action: Promise<unknown>, message: string) => {
    await action
    onDone(message)
  }

  if (open.what === 'send') {
    const name = documentNames[open.document]
    return (
      <ConfirmDialog
        title={`Send the ${name}?`}
        confirmLabel="Send"
        failedMessage="Couldn't send the document. Check your connection and try again."
        onConfirm={() => finish(actions.sendDocument(open.document), `${name} sent.`)}
        onClose={onClose}
      >
        <Typography>It goes to {saved.signers[open.document]} to sign.</Typography>
      </ConfirmDialog>
    )
  }
  if (open.what === 'accept') {
    const plan = saved.plans.find((p) => p.status === 'Sent')
    return (
      <ConfirmDialog
        title="Manually accept this proposal?"
        confirmLabel="Accept"
        failedMessage="Couldn't accept the proposal. Check your connection and try again."
        onConfirm={() => finish(actions.acceptPlan(plan!.letter), `Proposal ${proposalNumber} accepted.`)}
        onClose={onClose}
      >
        <Typography>
          This accepts Plan {plan?.letter}, {plan?.name}, for {saved.proposal.name} and starts the order. The
          proposal can't be edited after that.
        </Typography>
      </ConfirmDialog>
    )
  }
  if (open.what === 'cancel')
    return (
      <ConfirmDialog
        title="Cancel this proposal?"
        confirmLabel="Cancel Proposal"
        closeLabel="Keep it"
        failedMessage="Couldn't cancel the proposal. Check your connection and try again."
        onConfirm={() => finish(actions.cancel(), `Proposal ${proposalNumber} canceled.`)}
        onClose={onClose}
      >
        <Typography>
          Proposal {proposalNumber} stays on the account but can't be used again.
          {saved.proposal.orderStatus && ' Its order is canceled too.'}
        </Typography>
      </ConfirmDialog>
    )
  return <SubmitWindow saved={saved} onSubmit={actions.submitOrder} onDone={onDone} onClose={onClose} />
}

interface SubmitWindowProps {
  saved: SavedProposal
  onSubmit: () => Promise<unknown>
  onDone: (message: string) => void
  onClose: () => void
}

function SubmitWindow({ saved, onSubmit, onDone, onClose }: SubmitWindowProps) {
  const navigate = useNavigate()
  const ready = canSubmitOrder(saved)
  const { proposalNumber, utilityPacket } = saved.proposal
  if (!ready)
    return (
      <ConfirmDialog
        title="The order checklist isn't finished"
        confirmLabel="Open the Order"
        failedMessage="Couldn't open the order."
        onConfirm={async () => void navigate(pendingOrderPath(saved.proposal))}
        onClose={onClose}
      >
        <Typography>
          Order {proposalNumber} can be submitted once every question on its checklist is answered.
        </Typography>
      </ConfirmDialog>
    )
  const unsent = utilityPacket === 'Not Sent'
  return (
    <ConfirmDialog
      title={unsent ? 'Utility Packet Not Sent' : 'Submit this order?'}
      confirmLabel="Submit Order"
      failedMessage="Couldn't submit the order. Check your connection and try again."
      onConfirm={async () => {
        await onSubmit()
        onDone('Order submitted.')
      }}
      onClose={onClose}
    >
      {unsent ? (
        <Typography>
          You have not sent the Utility Packet for this proposal. Although you can submit the order without
          doing so, it may delay approval by the Order Processing Team.
        </Typography>
      ) : (
        <Typography>Order {proposalNumber} goes to the Order Processing Team for review.</Typography>
      )}
    </ConfirmDialog>
  )
}
