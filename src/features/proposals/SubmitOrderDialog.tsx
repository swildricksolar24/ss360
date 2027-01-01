import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { SavedProposal } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import { fixText, openFixes } from '../orders/fixReasons'
import { OrderAcknowledgement } from './OrderAcknowledgement'
import { isSentBack } from './savedProposal'

export interface SubmitOrderDialogProps {
  saved: SavedProposal
  onSubmit: () => Promise<unknown>
  onClose: () => void
}

/**
 * The last step of an order: what approval takes, and one button that both agrees to it and submits.
 * Nothing that is missing stops the order. One that was sent back only says what isn't fixed yet.
 */
export function SubmitOrderDialog({ saved, onSubmit, onClose }: SubmitOrderDialogProps) {
  if (isSentBack(saved.proposal)) {
    const open = openFixes(saved.fixes)
    return (
      <ConfirmDialog
        title="Submit the order again?"
        confirmLabel="Submit Again"
        failedMessage="Couldn't submit the order. Check your connection and try again."
        onConfirm={onSubmit}
        onClose={onClose}
      >
        <Typography>Order {saved.proposal.proposalNumber} goes back to the order processing team.</Typography>
        {open.length > 0 ? (
          <Alert severity="info">
            You can submit now. Not done yet:
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {open.map((fix) => (
                <li key={fix.id}>{fixText(fix).title}</li>
              ))}
            </Box>
          </Alert>
        ) : (
          saved.fixes.length > 0 && <Alert severity="success">Everything they asked for is done.</Alert>
        )}
      </ConfirmDialog>
    )
  }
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
      <Alert severity="info">You can submit now. If we need anything else, we'll let you know.</Alert>
    </ConfirmDialog>
  )
}
