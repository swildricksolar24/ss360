import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { SavedProposal } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import { OrderAcknowledgement } from './OrderAcknowledgement'
import { StillNeeded } from './StillNeeded'

export interface SubmitOrderDialogProps {
  saved: SavedProposal
  onSubmit: () => Promise<unknown>
  onClose: () => void
}

/**
 * The last step of an order: what approval takes, and one button that both agrees to it and submits.
 * Nothing that is missing stops the order.
 */
export function SubmitOrderDialog({ saved, onSubmit, onClose }: SubmitOrderDialogProps) {
  return (
    <ConfirmDialog
      title="Order Approval Acknowledgement"
      confirmLabel="Acknowledge and Submit"
      failedMessage="Couldn't submit the order. Check your connection and try again."
      maxWidth="sm"
      onConfirm={onSubmit}
      onClose={onClose}
    >
      <Typography>
        By submitting order {saved.proposal.proposalNumber}, you confirm you understand what it takes to be
        approved.
      </Typography>
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        <OrderAcknowledgement plan={saved.plans[0]} />
      </Box>
      <StillNeeded saved={saved} />
    </ConfirmDialog>
  )
}
