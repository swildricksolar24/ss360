import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'
import type { ProposalActions } from '../../api/proposals'
import type { AccountFile, NewFiles, SavedProposal } from '../../api/types'
import { AddFileDialog } from '../accounts/AddFileDialog'
import { LinkFilesDialog } from './LinkFilesDialog'
import { isOpen, orderWithDealer } from './savedProposal'

export interface ProposalFilesSource {
  /** The site's files that are part of the proposal. */
  files: readonly AccountFile[]
  /** Everything on file for the site. */
  siteFiles: readonly AccountFile[]
  customer: string
  /** Nothing can be taken off. */
  addOnly?: boolean
  /** Keeps new files with the site and links them. Left out where the files can only be read. */
  onAdd?: (files: NewFiles['files']) => Promise<unknown>
  /** Makes exactly these part of the proposal. */
  onLink?: (ids: string[]) => Promise<unknown>
}

/** A saved proposal's files. The office can add to an order, but nobody takes files off one it has. */
export const filesOfSaved = (
  { proposal, files, siteFiles }: SavedProposal,
  customer: string,
  actions: Pick<ProposalActions, 'addFiles' | 'linkFiles'>,
): ProposalFilesSource => ({
  files,
  siteFiles,
  customer,
  addOnly: !isOpen(proposal) && !orderWithDealer(proposal),
  ...(proposal.status !== 'Canceled' && { onAdd: actions.addFiles, onLink: actions.linkFiles }),
})

/** The two ways to put files on a proposal or its order: add new ones, or link the site's. Render `windows` too. */
export function useProposalFiles(
  { files, siteFiles, customer, addOnly, onAdd, onLink }: ProposalFilesSource,
  /** Where another button is the one to press. */
  { quiet = false } = {},
) {
  const [open, setOpen] = useState<'add' | 'bill' | 'link' | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const close = () => setOpen(null)
  const finish = (message: string) => {
    setDone(message)
    close()
  }
  return {
    addBill: onAdd && (() => setOpen('bill')),
    buttons: (
      <>
        {onLink && siteFiles.length > 0 && (
          <Button size="small" variant="outlined" onClick={() => setOpen('link')}>
            Link Site Files
          </Button>
        )}
        {onAdd && (
          <Button size="small" variant={quiet ? 'outlined' : 'contained'} onClick={() => setOpen('add')}>
            Add Files
          </Button>
        )}
      </>
    ),
    windows: (
      <>
        {onAdd && (open === 'add' || open === 'bill') && (
          <AddFileDialog
            customer={customer}
            utilityBill={open === 'bill'}
            onSubmit={async ({ files: added }) => {
              await onAdd(added)
              finish(added.length > 1 ? `${added.length} files added.` : 'File added.')
            }}
            onClose={close}
          />
        )}
        {onLink && open === 'link' && (
          <LinkFilesDialog
            siteFiles={siteFiles}
            linked={files}
            addOnly={addOnly}
            onSave={async (ids) => {
              await onLink(ids)
              finish('Files updated.')
            }}
            onClose={close}
          />
        )}
        <Snackbar
          open={done !== null}
          autoHideDuration={4000}
          onClose={() => setDone(null)}
          message={done}
          // Above an order's footer.
          sx={{ mb: 8 }}
        />
      </>
    ),
  }
}
