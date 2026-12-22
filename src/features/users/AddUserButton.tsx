import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'
import { useRoles, useSystemSettings } from '../../api/settings'
import { useAddUser, useUsers } from '../../api/users'
import { UserDialog } from './UserDialog'

/** Most people a dealer adds. */
const usualRole = 'Energy Consultant'

/** The Add User button, the window it opens, and the note afterwards. On Users and Settings → Users. */
export function AddUserButton() {
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState<string>()
  const users = useUsers()
  const roles = useRoles()
  const system = useSystemSettings()
  const add = useAddUser()
  const needed = [users, roles, system]
  const failed = open && needed.some((q) => q.isError && !q.isFetching)
  const ready = users.data && roles.data && system.data

  return (
    <>
      <Button
        variant="contained"
        loading={open && !ready && !failed}
        onClick={() => {
          for (const query of needed) if (query.isError) void query.refetch()
          setOpen(true)
        }}
      >
        Add User
      </Button>
      {open && ready && (
        <UserDialog
          roles={roles.data
            .filter((r) => r.status === 'Active')
            .sort((a, b) => Number(b.name === usualRole) - Number(a.name === usualRole))}
          roleNames={roles.data.map((r) => r.name)}
          takenEmails={users.data.map((u) => u.email)}
          defaults={system.data.saved.newUser}
          choices={system.data.choices}
          onSubmit={async (user) => {
            await add.mutateAsync(user)
            setOpen(false)
            setNotice(
              user.newRole
                ? `${user.name} was added, with the new role ${user.newRole.name}.`
                : `${user.name} was added.`,
            )
          }}
          onClose={() => setOpen(false)}
        />
      )}
      <Snackbar
        open={failed}
        onClose={() => setOpen(false)}
        autoHideDuration={6000}
        message="Couldn't open the form. Check your connection and try again."
      />
      <Snackbar
        open={notice !== undefined}
        onClose={() => setNotice(undefined)}
        autoHideDuration={4000}
        message={notice}
      />
    </>
  )
}
