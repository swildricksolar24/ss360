import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useRequestPasswordReset } from '../../api/auth'
import type { Dealer } from '../../api/types'
import { useSetUserStatus } from '../../api/users'
import { ConfirmDialog } from '../../components/data'
import { loginAsDealer } from '../auth/signedInUser'

/** What the office can do with a dealer's sign-in. */
export interface DealerOffice {
  setStatus: (dealer: Dealer) => void
  resetPassword: (dealer: Dealer) => void
  loginAs: (dealer: Dealer) => void
}

/** The office's actions on Users and User Details. Render `windows` on the page. */
export function useDealerOffice(): { office: DealerOffice; windows: ReactNode } {
  const [open, setOpen] = useState<{ what: 'status' | 'reset' | 'login'; dealer: Dealer } | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const setStatus = useSetUserStatus()
  const reset = useRequestPasswordReset()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const dealer = open?.dealer
  const deactivating = dealer?.status !== 'Inactive'
  const close = () => setOpen(null)

  return {
    office: {
      setStatus: (picked) => setOpen({ what: 'status', dealer: picked }),
      resetPassword: (picked) => setOpen({ what: 'reset', dealer: picked }),
      loginAs: (picked) => setOpen({ what: 'login', dealer: picked }),
    },
    windows: (
      <>
        {open?.what === 'status' && dealer && (
          <ConfirmDialog
            title={`${deactivating ? 'Deactivate' : 'Activate'} ${dealer.name}?`}
            confirmLabel={deactivating ? 'Deactivate' : 'Activate'}
            failedMessage="Couldn't change the user. Check your connection and try again."
            onConfirm={async () => {
              await setStatus.mutateAsync({ id: dealer.id, status: deactivating ? 'Inactive' : 'Active' })
              setDone(`${dealer.name} was ${deactivating ? 'deactivated' : 'activated'}.`)
            }}
            onClose={close}
          >
            <Typography>
              {deactivating ? "They won't be able to sign in." : 'They will be able to sign in again.'}
            </Typography>
          </ConfirmDialog>
        )}
        {open?.what === 'reset' && dealer && (
          <ConfirmDialog
            title="Send a password reset link?"
            confirmLabel="Send link"
            failedMessage="Couldn't send the link. Check your connection and try again."
            onConfirm={async () => {
              await reset.mutateAsync(dealer.email)
              setDone(`Password reset link sent to ${dealer.email}.`)
            }}
            onClose={close}
          >
            <Typography>
              {dealer.name} will get an email at {dealer.email} with a link to choose a new password.
            </Typography>
          </ConfirmDialog>
        )}
        {open?.what === 'login' && dealer && (
          <ConfirmDialog
            title={`Login as ${dealer.name}?`}
            confirmLabel="Login as Dealer"
            failedMessage="Couldn't sign in as this dealer. Try again."
            onConfirm={async () => {
              // First, as the page this is on may not be one a dealer can open.
              await navigate('/dashboard')
              loginAsDealer({ id: dealer.dealerId, name: dealer.name, email: dealer.email })
              // What the office loaded isn't for a dealer to see.
              queryClient.clear()
            }}
            onClose={close}
          >
            <Typography>
              You will see the portal as {dealer.name} of {dealer.company} does. To come back, use Sign in as.
            </Typography>
          </ConfirmDialog>
        )}
        <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
      </>
    ),
  }
}
