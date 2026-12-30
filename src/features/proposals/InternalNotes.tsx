import Box from '@mui/material/Box'
import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'
import { useAccount, useAddNote, useChangeRecord, useDeleteRecord } from '../../api/accounts'
import type { Proposal } from '../../api/types'
import { onSite } from '../accounts/accountSites'
import { NotesTable } from '../accounts/AccountTables'
import { AddNoteDialog } from '../accounts/AddNoteDialog'
import { useRole } from '../auth/signedInUser'
import { proposalAnchor } from './proposalMenu'

export interface InternalNotesProps extends Pick<Proposal, 'accountNumber' | 'siteNumber'> {
  /** Left out for a new proposal, which has no number yet. Its notes go on the site. */
  proposalNumber?: string
}

/**
 * The account page's notes, on a proposal: the same list for the site, the same windows. They are saved
 * right away, not with the proposal.
 */
export function InternalNotes({ accountNumber, siteNumber, proposalNumber }: InternalNotesProps) {
  const notes = useAccount(accountNumber).data?.notes ?? []
  const addNote = useAddNote(accountNumber).mutateAsync
  const change = useChangeRecord(accountNumber).mutateAsync
  const remove = useDeleteRecord(accountNumber).mutateAsync
  const forDrm = useRole() === 'DRM'
  const [adding, setAdding] = useState(false)
  const [done, setDone] = useState(false)
  return (
    <Box
      // Inside the proposal's form, which isn't what's being sent here.
      onSubmit={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (
          event.key === 'Enter' &&
          (event.target as HTMLElement).matches('input[type="text"], input[type="search"]')
        )
          event.preventDefault()
      }}
    >
      <NotesTable
        title="Internal Notes"
        id={proposalAnchor('notes')}
        accountNumber={accountNumber}
        notes={notes.filter(onSite(siteNumber))}
        onAdd={() => setAdding(true)}
        records={
          forDrm
            ? undefined
            : {
                change: (tab, id, fields) => change({ tab, id, change: fields }),
                remove: (tab, id) => remove({ tab, id }),
              }
        }
      />
      {adding && (
        <AddNoteDialog
          onSubmit={async (note) => {
            await addNote({ ...note, siteNumber, proposalNumber })
            setAdding(false)
            setDone(true)
          }}
          onClose={() => setAdding(false)}
        />
      )}
      <Snackbar open={done} autoHideDuration={4000} onClose={() => setDone(false)} message="Note added." />
    </Box>
  )
}
