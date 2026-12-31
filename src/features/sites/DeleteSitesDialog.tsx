import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import type { Proposal, Site } from '../../api/types'
import { NameList } from '../../components/data'
import { HoldButton } from '../../components/form'
import { countSites } from './countSites'
import { whySiteStays } from './DeleteSiteDialog'
import { SiteNames } from './SiteNames'

export interface DeleteSitesDialogProps {
  sites: Site[]
  /** Every proposal, to say what goes with the sites and which can't go. Omit while they load. */
  proposals?: Proposal[]
  /** Deletes those that can go. The window stays open with an error if this fails. */
  onConfirm: (sites: Site[]) => Promise<void>
  /** Marks those that can't go Lost instead. Left out, the window only explains. */
  onMarkLost?: (sites: Site[]) => Promise<void>
  onClose: () => void
}

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** What goes with the sites, e.g. "2 proposals and all other data". */
function belongings(sites: Site[], proposals: Proposal[]) {
  const numbers = new Set(sites.map((s) => s.siteNumber))
  const theirs = proposals.filter((p) => numbers.has(p.siteNumber)).length
  return theirs === 0 ? 'all site data' : `${count(theirs, 'proposal')} and all other data`
}

/**
 * Asks before deleting sites from the Sites list, with the same care as Delete Site on the account
 * page: sites with an order or an accepted proposal stay (they can be marked Lost instead), the rest
 * go once Delete is held down for 3 seconds, and it says it can't be undone.
 */
export function DeleteSitesDialog({
  sites,
  proposals,
  onConfirm,
  onMarkLost,
  onClose,
}: DeleteSitesDialogProps) {
  const [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready')
  const titleId = useId()
  const busy = state === 'busy'
  const loading = proposals === undefined
  const held = loading ? [] : sites.filter((s) => whySiteStays(proposals, s.siteNumber))
  const free = sites.filter((s) => !held.includes(s))
  const allHeld = !loading && free.length === 0
  const one = free.length === 1
  const holdId = useId()
  const deleteLabel = one ? 'Delete Site' : `Delete ${countSites(free.length)}`
  const title = allHeld
    ? held.length === 1
      ? "This Site Can't Be Deleted"
      : "These Sites Can't Be Deleted"
    : one
      ? `Delete Site ${free[0].siteNumber}?`
      : `Delete ${countSites(free.length)}?`

  async function run(action: () => Promise<void>) {
    setState('busy')
    try {
      await action()
      onClose()
    } catch {
      setState('failed')
    }
  }

  const heldList = (
    <NameList
      label="Sites that stay"
      items={held.map((s) => ({
        id: s.siteNumber,
        name: `${s.name}: ${whySiteStays(proposals ?? [], s.siteNumber)}`,
      }))}
    />
  )

  return (
    <Dialog open onClose={() => !busy && onClose()} aria-labelledby={titleId} fullWidth maxWidth="xs">
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {allHeld ? (
          <>
            <Typography>
              A site with an order or an accepted proposal can't be deleted: it would take records the
              customer and the office rely on.
            </Typography>
            {heldList}
            {onMarkLost && (
              <Typography>If the project isn't going ahead, mark the site Lost instead.</Typography>
            )}
          </>
        ) : (
          <>
            {free.length > 1 && <SiteNames sites={free} />}
            {one && (
              <Typography>
                Site {free[0].siteNumber} at {free[0].address.split(',')[0]} will be deleted from{' '}
                {free[0].name}'s account.
              </Typography>
            )}
            {held.length > 0 && (
              <Alert severity="info">
                {held.length === 1 ? '1 ticked site stays' : `${held.length} ticked sites stay`}: a site with
                an order or an accepted proposal can't be deleted.
                {heldList}
              </Alert>
            )}
            <Typography>
              This also deletes {loading ? 'all proposals and other data' : belongings(free, proposals)} for{' '}
              {one ? 'this site' : 'these sites'}.
            </Typography>
            <Alert severity="warning">This can't be undone.</Alert>
            <Typography id={holdId} variant="body2">
              To delete, press and hold {deleteLabel} until the bar fills (3 seconds).
            </Typography>
          </>
        )}
        {state === 'failed' && (
          <Alert severity="error">
            {allHeld
              ? "Couldn't change the sites. Check your connection and try again."
              : `Couldn't delete the ${one ? 'site' : 'sites'}. Check your connection and try again.`}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose} disabled={busy}>
          {allHeld && !onMarkLost ? 'Close' : 'Cancel'}
        </Button>
        {allHeld ? (
          onMarkLost && (
            <Button variant="contained" loading={busy} onClick={() => void run(() => onMarkLost(held))}>
              {state === 'failed' ? 'Try Again' : 'Mark as Lost'}
            </Button>
          )
        ) : (
          <HoldButton
            variant="contained"
            color="error"
            aria-describedby={holdId}
            disabled={loading}
            loading={busy}
            onConfirm={() => void run(() => onConfirm(free))}
          >
            {state === 'failed' ? 'Try Again' : deleteLabel}
          </HoldButton>
        )}
      </DialogActions>
    </Dialog>
  )
}
