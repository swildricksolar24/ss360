import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'
import { useAddRole, useRoles } from '../../api/settings'
import { AddRoleDialog } from './AddRoleDialog'

/** Settings → Roles: the Add Role button, the window it opens, and the note afterwards. */
export function AddRoleButton() {
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState<string>()
  const roles = useRoles()
  const add = useAddRole()
  return (
    <>
      {/* Off until the list is there, to check the new name against. */}
      <Button variant="contained" disabled={!roles.data} onClick={() => setOpen(true)}>
        Add Role
      </Button>
      {open && roles.data && (
        <AddRoleDialog
          roleNames={roles.data.map((r) => r.name)}
          onSubmit={async (role) => {
            await add.mutateAsync(role)
            setOpen(false)
            setNotice(`The role ${role.name} was added.`)
          }}
          onClose={() => setOpen(false)}
        />
      )}
      <Snackbar
        open={notice !== undefined}
        onClose={() => setNotice(undefined)}
        autoHideDuration={4000}
        message={notice}
      />
    </>
  )
}
