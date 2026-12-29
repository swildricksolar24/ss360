import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import type { AccountDetail, Site } from '../../api/types'
import { TextField } from '../../components/form'

export interface DeleteSiteDialogProps {
  site: Site
  /** The whole account, to say what goes with the site. */
  detail: AccountDetail
  /** The window stays open with an error if this fails. */
  onConfirm: () => Promise<void>
  /** For a site that can't be deleted: marks it Lost instead. Left out, the window only explains. */
  onMarkLost?: () => Promise<void>
  onClose: () => void
}

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** Why a site can't be deleted, or nothing: an order, or a proposal the customer accepted. */
export function whySiteStays({ proposals }: AccountDetail, siteNumber: string) {
  const theirs = proposals.filter((p) => p.siteNumber === siteNumber)
  if (theirs.some((p) => p.orderStatus)) return 'has an order'
  if (theirs.some((p) => p.status === 'Accepted')) return 'has an accepted proposal'
  return undefined
}

/**
 * Asks before deleting a site from its account page, with care: it lists what goes with the site, says
 * it can't be undone, and the red Delete Site button only works once the site number is typed. A site
 * with an order or an accepted proposal can't be deleted at all; it can be marked Lost instead.
 */
export function DeleteSiteDialog({ site, detail, onConfirm, onMarkLost, onClose }: DeleteSiteDialogProps) {
  const [typed, setTyped] = useState('')
  const [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready')
  const titleId = useId()
  const busy = state === 'busy'
  const stays = whySiteStays(detail, site.siteNumber)
  const own = <T extends { siteNumber?: string | null }>(all: T[]) =>
    all.filter((r) => r.siteNumber === site.siteNumber).length
  const street = site.address.split(',')[0]
  const matches = typed.trim() === site.siteNumber

  async function run(action: () => Promise<void>) {
    setState('busy')
    try {
      await action()
      onClose()
    } catch {
      setState('failed')
    }
  }

  return (
    <Dialog open onClose={() => !busy && onClose()} aria-labelledby={titleId} fullWidth maxWidth="xs">
      <DialogTitle id={titleId}>
        {stays ? "This Site Can't Be Deleted" : `Delete Site ${site.siteNumber}?`}
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {stays ? (
          <>
            <Typography>
              Site {site.siteNumber} at {street} {stays}. Deleting it would take records the customer and the
              office rely on.
            </Typography>
            {onMarkLost && (
              <Typography>If the project isn't going ahead, mark the site Lost instead.</Typography>
            )}
          </>
        ) : (
          <>
            <Typography>
              Site {site.siteNumber} at {street} will be deleted from {site.name}'s account, together with:
            </Typography>
            <Box component="ul" aria-label="Deleted with the site" sx={{ m: 0, pl: 3 }}>
              <li>{count(own(detail.proposals), 'proposal')}</li>
              <li>{count(own(detail.files), 'file')} on this site</li>
              <li>{count(own(detail.notes), 'note')} on this site</li>
            </Box>
            <Typography variant="body2" color="textSecondary">
              The account, its contacts and referrals, and files and notes for the whole account stay.
            </Typography>
            <Alert severity="warning">This can't be undone.</Alert>
            <TextField
              label={`Type ${site.siteNumber} to confirm`}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
              disabled={busy}
            />
          </>
        )}
        {state === 'failed' && (
          <Alert severity="error">
            {stays
              ? "Couldn't change the site. Check your connection and try again."
              : "Couldn't delete the site. Check your connection and try again."}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose} disabled={busy}>
          {stays && !onMarkLost ? 'Close' : 'Cancel'}
        </Button>
        {stays ? (
          onMarkLost && (
            <Button variant="contained" loading={busy} onClick={() => void run(onMarkLost)}>
              {state === 'failed' ? 'Try Again' : 'Mark as Lost'}
            </Button>
          )
        ) : (
          <Button
            variant="contained"
            color="error"
            disabled={!matches}
            loading={busy}
            onClick={() => void run(onConfirm)}
          >
            {state === 'failed' ? 'Try Again' : 'Delete Site'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}
