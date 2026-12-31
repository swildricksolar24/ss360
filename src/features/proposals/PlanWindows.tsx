import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import { Link as RouterLink } from 'react-router'
import type { Account, CreditCheck, Proposal, ProposalPlan, SavedProposal } from '../../api/types'
import { ConfirmDialog, ListRow, RowList, StatusChip } from '../../components/data'
import { formatCurrency, formatDate, formatDollars } from '../../lib/format'
import { proposalPath } from '../../lib/paths'
import { planTitle } from './savedProposal'

const TellCustomer = ({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) => (
  <FormControlLabel
    control={<Checkbox size="small" checked={on} onChange={(_, next) => onChange(next)} />}
    label="Email the customer about the cancellation"
  />
)

interface AcceptPlanDialogProps {
  saved: SavedProposal
  plan: ProposalPlan
  title?: string
  onAccept: (options: { cancelOther?: boolean; tellCustomer?: boolean }) => Promise<unknown>
  onClose: () => void
}

/** Accepting for the customer. A site has one accepted proposal, so another one is canceled with it. */
export function AcceptPlanDialog({
  saved: { proposal, acceptedForSite },
  plan,
  title = `Accept Plan ${plan.letter}?`,
  onAccept,
  onClose,
}: AcceptPlanDialogProps) {
  const [tell, setTell] = useState(false)
  const others = acceptedForSite.length > 0
  return (
    <ConfirmDialog
      title={title}
      confirmLabel={others ? 'Cancel Other and Accept' : 'Accept'}
      closeLabel={others ? 'Back' : 'Cancel'}
      failedMessage="Couldn't accept the plan. Check your connection and try again."
      onConfirm={() => onAccept(others ? { cancelOther: true, tellCustomer: tell } : {})}
      onClose={onClose}
    >
      <RowList label="The plan">
        <ListRow compact detail="Plan" end={planTitle(plan)} />
        {plan.monthlyPayment !== null && (
          <ListRow compact detail="Monthly Payment" end={formatCurrency(plan.monthlyPayment)} />
        )}
        <ListRow compact detail="System Net Cost" end={formatCurrency(plan.netCost)} />
      </RowList>
      {others && (
        <Box>
          <Alert severity="warning">
            This site already has an accepted proposal:{' '}
            {acceptedForSite.map((proposalNumber, i) => (
              <span key={proposalNumber}>
                {i > 0 && ', '}
                <Link
                  component={RouterLink}
                  to={proposalPath({ ...proposal, proposalNumber })}
                  color="inherit"
                >
                  {proposalNumber}
                </Link>
              </span>
            ))}
            . Accepting this one cancels it and its order.
          </Alert>
          <TellCustomer on={tell} onChange={setTell} />
        </Box>
      )}
      <Typography>
        This accepts the plan for {proposal.name} and locks the proposal. You can then send the documents for
        the order.
      </Typography>
      <Typography variant="body2" color="textSecondary">
        To pick another plan later, cancel this proposal, then copy it or make a new one.
      </Typography>
    </ConfirmDialog>
  )
}

interface CancelProposalDialogProps {
  proposal: Proposal
  onCancel: (tellCustomer: boolean) => Promise<unknown>
  onClose: () => void
}

export function CancelProposalDialog({
  proposal: { proposalNumber, orderStatus },
  onCancel,
  onClose,
}: CancelProposalDialogProps) {
  const [tell, setTell] = useState(false)
  return (
    <ConfirmDialog
      title="Cancel this proposal?"
      confirmLabel="Cancel Proposal"
      closeLabel="Keep It"
      failedMessage="Couldn't cancel the proposal. Check your connection and try again."
      onConfirm={() => onCancel(tell)}
      onClose={onClose}
    >
      <Typography>
        Proposal {proposalNumber} stays on the account but can't be used again.
        {orderStatus && ' Its order is canceled too.'}
      </Typography>
      <TellCustomer on={tell} onChange={setTell} />
    </ConfirmDialog>
  )
}

interface CreditCheckDialogProps {
  plan: ProposalPlan
  account: Account
  credit: CreditCheck | null
  onSend: () => Promise<unknown>
  onClose: () => void
}

/** Sends the finance company's own form, so nothing about anyone's credit is typed into the portal. */
export function CreditCheckDialog({ plan, account, credit, onSend, onClose }: CreditCheckDialogProps) {
  const again = credit?.company === plan.company
  return (
    <ConfirmDialog
      title="Perform Credit Check"
      confirmLabel="Send Application"
      failedMessage="Couldn't send the application. Check your connection and try again."
      onConfirm={onSend}
      onClose={onClose}
    >
      <RowList label="Credit check">
        <ListRow compact detail="Finance Company" end={plan.company} />
        <ListRow compact detail="Goes To" end={account.email} />
      </RowList>
      <Typography>
        {account.name} gets a link to {plan.company}'s credit application and fills it in there.
      </Typography>
      {again && (
        <Alert severity="warning">
          {credit.status === 'Application Sent'
            ? `An application was already sent ${formatDate(credit.updatedOn)}.`
            : `Their credit was already checked ${formatDate(credit.updatedOn)}. A new check replaces it.`}
        </Alert>
      )}
    </ConfirmDialog>
  )
}

/** Live's Credit Overview, or for STF its Credit Check History. */
export function CreditOverviewDialog({
  title,
  credit,
  onClose,
}: {
  title: string
  credit: CreditCheck
  onClose: () => void
}) {
  const titleId = useId()
  return (
    <Dialog open onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="xs">
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent>
        <RowList label={title}>
          <ListRow compact detail="Finance Company" end={credit.company} />
          <ListRow compact detail="Credit Status" end={<StatusChip label={credit.status} />} />
          <ListRow
            compact
            detail="Borrowing Limit"
            end={credit.limit === null ? '--' : formatDollars(credit.limit)}
          />
          <ListRow compact detail="Expires" end={formatDate(credit.expiresOn)} />
          <ListRow compact detail="Updated" end={formatDate(credit.updatedOn)} />
        </RowList>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  )
}
