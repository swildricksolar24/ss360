import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'
import { useProposals } from '../../api/proposals'
import { useSiteActions } from '../../api/sites'
import type { Site } from '../../api/types'
import { countSites } from './countSites'
import { DeleteSitesDialog } from './DeleteSitesDialog'
import { SiteStatusDialog } from './SiteStatusDialog'

/** What can be done from the list of sites, to one or several. */
export interface SiteEditor {
  updateStatus: (sites: Site[]) => void
  remove: (sites: Site[]) => void
}

const which = (sites: Site[]) =>
  sites.length === 1 ? `Site ${sites[0].siteNumber}` : countSites(sites.length)

/** Opens the windows for those. Render `windows` on the page. `onChanged` gets the changed sites' numbers. */
export function useSiteEditor(onChanged: (siteNumbers: string[]) => void) {
  const actions = useSiteActions()
  const { data: proposals } = useProposals()
  const [open, setOpen] = useState<{ what: 'status' | 'delete'; sites: Site[] } | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const close = () => setOpen(null)
  const finish = (sites: Site[], message: string) => {
    onChanged(sites.map((s) => s.siteNumber))
    setDone(message)
  }
  const numbers = (sites: Site[]) => sites.map((s) => s.siteNumber)
  const editor: SiteEditor = {
    updateStatus: (sites) => setOpen({ what: 'status', sites }),
    remove: (sites) => setOpen({ what: 'delete', sites }),
  }
  return {
    editor,
    windows: (
      <>
        {open?.what === 'status' && (
          <SiteStatusDialog
            sites={open.sites}
            onSave={async (status, notes) => {
              await actions.setStatus({ siteNumbers: numbers(open.sites), status, notes })
              close()
              finish(
                open.sites,
                `${which(open.sites)} ${open.sites.length === 1 ? 'is' : 'are'} now ${status}.`,
              )
            }}
            onClose={close}
          />
        )}
        {open?.what === 'delete' && (
          <DeleteSitesDialog
            sites={open.sites}
            proposals={proposals}
            onConfirm={async (going) => {
              await actions.remove(numbers(going))
              finish(going, `${which(going)} deleted.`)
            }}
            onMarkLost={async (staying) => {
              await actions.setStatus({
                siteNumbers: numbers(staying),
                status: 'Lost',
                notes: 'Marked Lost instead of deleted',
              })
              finish(staying, `${which(staying)} ${staying.length === 1 ? 'is' : 'are'} now Lost.`)
            }}
            onClose={close}
          />
        )}
        <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
      </>
    ),
  }
}
