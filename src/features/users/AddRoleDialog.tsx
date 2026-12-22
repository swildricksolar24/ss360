import { useState } from 'react'
import type { NewRole } from '../../api/types'
import { FieldGrid, FormDialog, FormSection, TextField, useFormSending } from '../../components/form'
import { PermissionGrid } from './PermissionGrid'
import { newRolePermissions, samePermissions } from './permissions'
import { maxRoleName, roleNameProblem } from './roleName'

export interface AddRoleDialogProps {
  /** Names already in use. */
  roleNames: string[]
  /** Saves the role. The window stays open with an error if this fails. */
  onSubmit: (role: NewRole) => Promise<void>
  onClose: () => void
}

/** Settings → Roles → Add Role. A name, and what people with the role can see and do. */
export function AddRoleDialog({ roleNames, onSubmit, onClose }: AddRoleDialogProps) {
  const [name, setName] = useState('')
  const [permissions, setPermissions] = useState(newRolePermissions)
  const [problem, setProblem] = useState<string>()
  const { state, send } = useFormSending()

  function submit() {
    const found = roleNameProblem(name, roleNames)
    setProblem(found)
    if (!found) void send(() => onSubmit({ name: name.trim(), permissions }))
  }

  return (
    <FormDialog
      title="Add Role"
      submitLabel="Add Role"
      onSubmit={submit}
      onClose={onClose}
      dirty={name.trim() !== '' || !samePermissions(permissions, newRolePermissions)}
      state={state}
      failedMessage="Couldn't add the role. Check your connection and try again."
    >
      <FormSection title="Role" headingLevel={3}>
        <FieldGrid columns={2}>
          <TextField
            label="Role Name"
            required
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setProblem(undefined)
            }}
            error={problem}
            slotProps={{ htmlInput: { maxLength: maxRoleName } }}
          />
        </FieldGrid>
      </FormSection>
      <FormSection title="Permissions" headingLevel={3}>
        <PermissionGrid value={permissions} onChange={setPermissions} />
      </FormSection>
    </FormDialog>
  )
}
