import Typography from '@mui/material/Typography'
import type { Proposal, Site } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import { countSites } from './countSites'
import { SiteNames } from './SiteNames'

export interface DeleteSitesDialogProps {
  sites: Site[]
  /** Every proposal, to say how many go with the sites. Omit while they load. */
  proposals?: Proposal[]
  /** The window stays open with an error if this fails. */
  onConfirm: () => Promise<void>
  onClose: () => void
}

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** What goes with the sites, e.g. "2 proposals, 1 order and all other data". */
function belongings(sites: Site[], proposals: Proposal[] | undefined) {
  if (!proposals) return 'all proposals and other data'
  const numbers = new Set(sites.map((s) => s.siteNumber))
  const theirs = proposals.filter((p) => numbers.has(p.siteNumber))
  const orders = theirs.filter((p) => p.orderStatus).length
  if (theirs.length === 0) return 'all site data'
  if (orders === 0) return `${count(theirs.length, 'proposal')} and all other data`
  return `${count(theirs.length, 'proposal')}, ${count(orders, 'order')} and all other data`
}

/** Asks before deleting one or several sites. As on live, everything on them goes too. */
export function DeleteSitesDialog({ sites, proposals, onConfirm, onClose }: DeleteSitesDialogProps) {
  const several = sites.length > 1
  const [first] = sites
  return (
    <ConfirmDialog
      title={several ? `Delete ${countSites(sites.length)}?` : 'Delete this site?'}
      confirmLabel="Delete"
      failedMessage={`Couldn't delete the ${several ? 'sites' : 'site'}. Check your connection and try again.`}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      {several ? (
        <SiteNames sites={sites} />
      ) : (
        <Typography>
          Site {first.siteNumber} at {first.address.split(',')[0]} will be removed from {first.name}'s
          account.
        </Typography>
      )}
      <Typography>
        This also deletes {belongings(sites, proposals)} for {several ? 'these sites' : 'this site'}. It can't
        be undone.
      </Typography>
    </ConfirmDialog>
  )
}
