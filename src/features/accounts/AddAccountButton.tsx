import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { useAccounts, useAddAccount } from '../../api/accounts'
import { findUtilities, useAddSite } from '../../api/sites'
import type { Account } from '../../api/types'
import { accountPath } from '../../lib/paths'
import { AddSiteDialog } from '../sites/AddSiteDialog'
import { AddAccountDialog } from './AddAccountDialog'

/**
 * The Add Account button and its windows, on the dashboard and Accounts. "Add Site" saves the account
 * and goes on to the site form; the account is kept if that one is closed.
 */
export function AddAccountButton({ startIcon, disabled }: { startIcon?: ReactNode; disabled?: boolean }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  /** The saved account, while its first site is being added. */
  const [siteFor, setSiteFor] = useState<Account | null>(null)
  const [added, setAdded] = useState<Account | null>(null)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const accounts = useAccounts()
  const addAccount = useAddAccount()
  const addSite = useAddSite(siteFor?.accountNumber ?? '')

  function tell(account: Account) {
    setAdded(account)
    setNoticeOpen(true)
  }

  return (
    <>
      <Button variant="contained" startIcon={startIcon} disabled={disabled} onClick={() => setOpen(true)}>
        Add Account
      </Button>
      {open && (
        <AddAccountDialog
          knownNames={[...new Set(accounts.data?.map((a) => a.name))].sort()}
          onSubmit={async (values, withSite) => {
            const account = await addAccount.mutateAsync(values)
            setOpen(false)
            if (withSite) setSiteFor(account)
            else tell(account)
          }}
          onClose={() => setOpen(false)}
        />
      )}
      {siteFor && (
        <AddSiteDialog
          customer={siteFor.name}
          accountNumber={siteFor.accountNumber}
          findUtilities={findUtilities}
          onSubmit={async (values) => {
            const site = await addSite.mutateAsync(values)
            void navigate(accountPath(siteFor.accountNumber, 'details', site.siteNumber), {
              state: { notice: `${siteFor.name} was added, with a site.` },
            })
          }}
          onClose={() => {
            tell(siteFor)
            setSiteFor(null)
          }}
        />
      )}
      <Snackbar
        open={noticeOpen}
        onClose={(_, reason) => reason !== 'clickaway' && setNoticeOpen(false)}
        autoHideDuration={8000}
        message={`${added?.name} was added, without a site.`}
        action={
          added && (
            <Button
              size="small"
              color="inherit"
              component={RouterLink}
              to={accountPath(added.accountNumber, 'details')}
            >
              Open account
            </Button>
          )
        }
      />
    </>
  )
}
