import Backdrop from '@mui/material/Backdrop'
import CircularProgress from '@mui/material/CircularProgress'
import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { useAccounts, useTransferAccounts } from '../../api/accounts'
import { useRequestPasswordReset } from '../../api/auth'
import { useRoles, useSystemSettings } from '../../api/settings'
import type { UserStatus } from '../../api/types'
import { useSetUserStatus, useUpdateUser, useUser, useUsers } from '../../api/users'
import { ActionsMenu, ConfirmDialog } from '../../components/data'
import { TextField } from '../../components/form'
import { countAccounts } from '../accounts/countAccounts'
import { TransferDialog } from '../accounts/TransferDialog'
import { UserDialog } from './UserDialog'

/** Same limit as the live portal. */
const maxNotes = 250

/** What changing someone's status is called, does, and is announced as. */
const statusChanges = {
  activate: {
    to: 'Active',
    label: 'Activate',
    effect: 'They will be able to sign in again.',
    done: 'activated',
  },
  deactivate: {
    to: 'Inactive',
    label: 'Deactivate',
    effect: "They won't be able to sign in.",
    done: 'deactivated',
  },
  lock: {
    to: 'Locked',
    label: 'Lock',
    effect: "They won't be able to sign in until they are unlocked.",
    done: 'locked',
  },
  unlock: { to: 'Active', label: 'Unlock', effect: 'They will be able to sign in again.', done: 'unlocked' },
} as const satisfies Record<string, { to: UserStatus; label: string; effect: string; done: string }>
type StatusChange = keyof typeof statusChanges

/** What live offers for each status. Someone locked has to be unlocked before anything else. */
const offered: Record<UserStatus, StatusChange[]> = {
  Active: ['lock', 'deactivate'],
  Locked: ['unlock'],
  Inactive: ['activate'],
}

/**
 * Opens Edit User, with everything else that can be done to a user in its Actions menu. Show
 * `editor` on the page and call `edit` with a user's id. Used on Users and on Settings → Users.
 */
export function useUserEditor() {
  const [id, setId] = useState<string | null>(null)
  const [asking, setAsking] = useState<StatusChange | 'reset' | 'transfer' | null>(null)
  const [notes, setNotes] = useState('')
  const [notice, setNotice] = useState<string>()
  const detail = useUser(id)
  const users = useUsers()
  const roles = useRoles()
  const system = useSystemSettings()
  const accounts = useAccounts()
  const update = useUpdateUser()
  const setStatus = useSetUserStatus()
  const reset = useRequestPasswordReset()
  const transfer = useTransferAccounts()

  const needed = [detail, roles, system]
  const ready = detail.data && roles.data && system.data
  const failed = id !== null && !ready && needed.some((q) => q.isError && !q.isFetching)
  const user = detail.data?.user
  const theirs = accounts.data?.filter((a) => a.accountRep === user?.name) ?? []
  const change = asking && asking !== 'reset' && asking !== 'transfer' ? statusChanges[asking] : null

  function ask(what: NonNullable<typeof asking>) {
    setNotes('')
    setAsking(what)
  }
  const stopAsking = () => setAsking(null)

  const editor = (
    <>
      <Backdrop open={id !== null && !ready && !failed} sx={{ zIndex: 'modal' }}>
        <CircularProgress aria-label="Opening the user" />
      </Backdrop>
      {ready && user && (
        <>
          <UserDialog
            existing={detail.data}
            roles={roles.data.filter((r) => r.status === 'Active')}
            roleNames={roles.data.map((r) => r.name)}
            takenEmails={[]}
            defaults={detail.data.defaults}
            choices={system.data.choices}
            actions={
              <ActionsMenu
                label="Actions"
                fullLabel={`Actions for ${user.name}`}
                size="small"
                actions={[
                  ...(user.status === 'Active'
                    ? [{ label: 'Reset Password', onSelect: () => ask('reset') }]
                    : []),
                  ...(theirs.length > 0
                    ? [{ label: 'Transfer Accounts', onSelect: () => ask('transfer') }]
                    : []),
                  ...offered[user.status].map((c) => ({
                    label: statusChanges[c].label,
                    onSelect: () => ask(c),
                  })),
                ]}
              />
            }
            onSubmit={async ({ name, phone, roleId, newRole, defaults }, deactivateNotes) => {
              await update.mutateAsync({
                id: user.id,
                name,
                phone,
                roleId,
                newRole,
                defaults,
                deactivateNotes,
              })
              setId(null)
              setNotice(
                newRole ? `${name} was updated, with the new role ${newRole.name}.` : `${name} was updated.`,
              )
            }}
            onClose={() => setId(null)}
          />
          {asking === 'reset' && (
            <ConfirmDialog
              title="Send a password reset link?"
              confirmLabel="Send link"
              failedMessage="Couldn't send the link. Check your connection and try again."
              onConfirm={async () => {
                await reset.mutateAsync(user.email)
                setNotice(`Password reset link sent to ${user.email}.`)
              }}
              onClose={stopAsking}
            >
              <Typography>
                {user.name} will get an email at {user.email} with a link to choose a new password.
              </Typography>
            </ConfirmDialog>
          )}
          {change && (
            <ConfirmDialog
              title={`${change.label} ${user.name}?`}
              confirmLabel={change.label}
              failedMessage={`Couldn't ${change.label.toLowerCase()} the user. Check your connection and try again.`}
              onConfirm={async () => {
                await setStatus.mutateAsync({
                  id: user.id,
                  status: change.to,
                  ...(notes.trim() && { notes: notes.trim() }),
                })
                setNotice(`${user.name} was ${change.done}.`)
              }}
              onClose={stopAsking}
            >
              <Typography>
                {change.effect}
                {change.to === 'Inactive' &&
                  theirs.length > 0 &&
                  ` Their ${countAccounts(theirs.length)} will stay with them unless you transfer them first.`}
              </Typography>
              {change.to === 'Inactive' && (
                <TextField
                  label="Notes"
                  multiline
                  minRows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  helperText={`${notes.length} of ${maxNotes} characters`}
                  slotProps={{ htmlInput: { maxLength: maxNotes } }}
                />
              )}
            </ConfirmDialog>
          )}
          {asking === 'transfer' && (
            <TransferDialog
              accounts={theirs}
              users={users}
              onConfirm={async (moving, to) => {
                await transfer.mutateAsync({
                  accountNumbers: moving.map((a) => a.accountNumber),
                  userId: to.id,
                })
                stopAsking()
                setNotice(`${countAccounts(moving.length)} transferred to ${to.name}.`)
              }}
              onClose={stopAsking}
            />
          )}
        </>
      )}
      <Snackbar
        open={failed}
        onClose={() => setId(null)}
        autoHideDuration={6000}
        message="Couldn't open the user. Check your connection and try again."
      />
      <Snackbar
        open={notice !== undefined}
        onClose={() => setNotice(undefined)}
        autoHideDuration={4000}
        message={notice}
      />
    </>
  )

  return {
    edit: (userId: string) => {
      for (const query of [roles, system]) if (query.isError) void query.refetch()
      setId(userId)
    },
    editor,
  }
}
