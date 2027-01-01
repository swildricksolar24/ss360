import Typography from '@mui/material/Typography'
import type { SavedProposal } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import { stillNeeded } from './savedProposal'

export interface SubmitOrderDialogProps {
  saved: SavedProposal
  onSubmit: () => Promise<unknown>
  onClose: () => void
}

/** Asks before the order goes in, and lists what approval still takes. None of it stops the order. */
export function SubmitOrderDialog({ saved, onSubmit, onClose }: SubmitOrderDialogProps) {
  const needed = stillNeeded(saved)
  return (
    <ConfirmDialog
      title="Submit this order?"
      confirmLabel="Submit Order"
      failedMessage="Couldn't submit the order. Check your connection and try again."
      onConfirm={onSubmit}
      onClose={onClose}
    >
      <Typography>
        Order {saved.proposal.proposalNumber} goes to the order processing team for review.
      </Typography>
      {needed.length > 0 && (
        <>
          <Typography sx={{ mt: 1.5 }}>You can submit now. Approval still needs:</Typography>
          <Typography component="ul" sx={{ m: 0, pl: 3 }}>
            {needed.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </Typography>
        </>
      )}
    </ConfirmDialog>
  )
}
