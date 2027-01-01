import Alert from '@mui/material/Alert'
import type { SavedProposal } from '../../api/types'
import { stillNeeded } from './savedProposal'

/** What the portal can tell is missing for approval. It never stops the order. */
export function StillNeeded({ saved }: { saved: SavedProposal }) {
  const needed = stillNeeded(saved)
  return needed.length ? (
    <Alert severity="info">You can submit now. Still needed for approval: {needed.join(', ')}.</Alert>
  ) : (
    <Alert severity="success">The utility bill and both signed documents are in.</Alert>
  )
}
