import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { useSiteActions } from '../../api/sites'
import type { Site } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import { SiteStatusDialog } from './SiteStatusDialog'

/** The office's row actions on the list of sites. Render `windows` on the page. */
export function useSiteOffice() {
  const actions = useSiteActions()
  const [open, setOpen] = useState<{ what: 'status' | 'delete'; site: Site } | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const close = () => setOpen(null)
  return {
    office: {
      updateStatus: (site: Site) => setOpen({ what: 'status', site }),
      remove: (site: Site) => setOpen({ what: 'delete', site }),
    },
    windows: (
      <>
        {open?.what === 'status' && (
          <SiteStatusDialog
            site={open.site}
            onSave={async (status) => {
              await actions.setStatus(open.site.siteNumber, status)
              close()
              setDone(`Site ${open.site.siteNumber} is now ${status}.`)
            }}
            onClose={close}
          />
        )}
        {open?.what === 'delete' && (
          <ConfirmDialog
            title="Delete this site?"
            confirmLabel="Delete"
            failedMessage="Couldn't delete the site. One that has proposals can't be deleted."
            onConfirm={async () => {
              await actions.remove(open.site.siteNumber)
              setDone(`Site ${open.site.siteNumber} deleted.`)
            }}
            onClose={close}
          >
            <Typography>
              Site {open.site.siteNumber} at {open.site.address.split(',')[0]} will be removed from{' '}
              {open.site.name}'s account. This can't be undone.
            </Typography>
          </ConfirmDialog>
        )}
        <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
      </>
    ),
  }
}
