import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { ProposalActions } from '../../api/proposals'
import type { OrderFix, SavedProposal } from '../../api/types'
import { ConfirmDialog } from '../../components/data'
import { AccountSection } from '../accounts/AccountSection'
import { AddFileDialog } from '../accounts/AddFileDialog'
import { callToActionSx } from '../proposals/callToAction'
import { documentNames } from '../proposals/savedProposal'
import { FixList } from './FixList'
import { fixCount, fixText, reasonOf, type FixAction } from './fixReasons'

export type OrderFixActions = Pick<ProposalActions, 'addFiles' | 'sendDocument' | 'setFixed'>

const buttons: Record<FixAction, string> = {
  bill: 'Add Utility Bill',
  files: 'Add Files',
  agreement: 'Send Agreement',
  utilityPacket: 'Send Utility Packet',
}

export interface OrderFixesProps {
  saved: SavedProposal
  customer: string
  actions: OrderFixActions
  /** Opens the window that submits it. */
  onSubmit: () => void
}

/**
 * An order the office sent back: each thing to fix, with the button that does it, then the way to send it
 * in again. Doing one checks it off. Like the first time, nothing that is still open stops the order.
 */
export function OrderFixes({ saved, customer, actions, onSubmit }: OrderFixesProps) {
  const { fixes, signers } = saved
  const [open, setOpen] = useState<OrderFix | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const action = open ? reasonOf(open.reason)?.action : undefined
  const close = () => setOpen(null)

  async function check(fix: OrderFix, done: boolean) {
    try {
      await actions.setFixed(fix.id, done)
    } catch {
      setMessage("Couldn't save that. Check your connection and try again.")
    }
  }

  return (
    <AccountSection title="Fix and Submit Again" aside={fixes.length ? fixCount(fixes) : undefined}>
      <Typography color="textSecondary">
        {fixes.length
          ? 'The order processing team needs these before the order can be approved.'
          : 'The order processing team sent this order back. Their notes are in its Processing Checklist.'}
      </Typography>
      {fixes.length > 0 && (
        <FixList
          fixes={fixes}
          onCheck={(fix, done) => void check(fix, done)}
          actionFor={(fix) => {
            const does = reasonOf(fix.reason)?.action
            return (
              does && (
                <Button
                  size="small"
                  variant="outlined"
                  aria-label={`${buttons[does]}: ${fixText(fix).title}`}
                  onClick={() => setOpen(fix)}
                >
                  {buttons[does]}
                </Button>
              )
            )
          }}
        />
      )}
      <Box>
        <Button variant="contained" sx={callToActionSx} onClick={onSubmit}>
          Submit Again
        </Button>
      </Box>

      {open && (action === 'bill' || action === 'files') && (
        <AddFileDialog
          customer={customer}
          utilityBill={action === 'bill'}
          onSubmit={async ({ files }) => {
            await actions.addFiles(files)
            await actions.setFixed(open.id, true)
            setMessage(files.length > 1 ? `${files.length} files added.` : 'File added.')
            close()
          }}
          onClose={close}
        />
      )}
      {(action === 'agreement' || action === 'utilityPacket') && (
        <ConfirmDialog
          title={`Send the ${documentNames[action]}?`}
          confirmLabel="Send"
          failedMessage="Couldn't send the document. Check your connection and try again."
          onConfirm={async () => {
            // Checks it off too.
            await actions.sendDocument(action)
            setMessage(`${documentNames[action]} sent.`)
          }}
          onClose={close}
        >
          <Typography>It goes to {signers[action]} to sign.</Typography>
        </ConfirmDialog>
      )}
      <Snackbar
        open={message !== null}
        autoHideDuration={4000}
        onClose={() => setMessage(null)}
        message={message}
      />
    </AccountSection>
  )
}
