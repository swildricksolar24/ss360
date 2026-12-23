import Snackbar from '@mui/material/Snackbar'
import { useState, type ReactNode } from 'react'
import type { ProposalDocument } from '../../api/types'
import { ProposalWindow, type OpenWindow } from './ProposalWindow'

/** What can be done to a proposal from a list, without opening it. */
export interface ProposalOffice {
  sendDocument: (proposalNumber: string, document: ProposalDocument) => void
  submitOrder: (proposalNumber: string) => void
  accept: (proposalNumber: string) => void
  cancel: (proposalNumber: string) => void
}

/** The row actions on lists of proposals and orders still to submit. Render `windows` on the page. */
export function useProposalOffice(): { proposalOffice: ProposalOffice; windows: ReactNode } {
  const [open, setOpen] = useState<OpenWindow | null>(null)
  const [done, setDone] = useState<string | null>(null)
  return {
    proposalOffice: {
      sendDocument: (proposalNumber, document) => setOpen({ what: 'send', proposalNumber, document }),
      submitOrder: (proposalNumber) => setOpen({ what: 'submit', proposalNumber }),
      accept: (proposalNumber) => setOpen({ what: 'accept', proposalNumber }),
      cancel: (proposalNumber) => setOpen({ what: 'cancel', proposalNumber }),
    },
    windows: (
      <>
        {open && (
          <ProposalWindow
            key={`${open.what}-${open.proposalNumber}`}
            open={open}
            onDone={setDone}
            onClose={() => setOpen(null)}
          />
        )}
        <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
      </>
    ),
  }
}
