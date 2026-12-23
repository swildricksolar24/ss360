import Box from '@mui/material/Box'
import type { ReactElement, ReactNode } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import {
  useDealerInfo,
  useProposalBranding,
  useRoles,
  useSaveDealerInfo,
  useSaveProposalBranding,
  useSaveSystemSettings,
  useSystemSettings,
} from '../../api/settings'
import { useUsers } from '../../api/users'
import { QueryState } from '../../components/data'
import { updateUser, useSignedInUser } from '../auth/signedInUser'
import { AddRoleButton } from '../users/AddRoleButton'
import { AddUserButton } from '../users/AddUserButton'
import { UsersTable } from '../users/UsersTable'
import { useUserEditor } from '../users/useUserEditor'
import { BrandingForm } from './BrandingForm'
import { DealerInfoForm } from './DealerInfoForm'
import { RolesTable } from './RolesTable'
import { SettingsLayout } from './SettingsLayout'
import { isSettingsTab, type SettingsTab } from './settingsTabs'
import { SystemForm } from './SystemForm'

const contents: Record<SettingsTab, ReactElement> = {
  dealer: <DealerTab />,
  system: <SystemTab />,
  proposals: <ProposalsTab />,
  roles: <RolesTab />,
  users: <UsersTab />,
}
/** The lists have a button to add to them. */
const addButtons: Partial<Record<SettingsTab, ReactElement>> = {
  roles: <AddRoleButton />,
  users: <AddUserButton />,
}

/** /settings/:tab. Opens from the profile menu. */
export function SettingsPage() {
  const { tab } = useParams()
  const navigate = useNavigate()
  const { role } = useSignedInUser()
  if (role === 'DRM') return <Navigate to="/dashboard" replace />
  if (!isSettingsTab(tab)) return <Navigate to="/settings/dealer" replace />
  return (
    <SettingsLayout tab={tab} onTab={(next) => void navigate(`/settings/${next}`)} actions={addButtons[tab]}>
      {contents[tab]}
    </SettingsLayout>
  )
}

function DealerTab() {
  const user = useSignedInUser()
  const save = useSaveDealerInfo()
  return (
    <QueryState query={useDealerInfo()} label="your settings">
      {(info) => (
        <DealerInfoForm
          // The prototype's API doesn't know who signed in, so the browser fills that part in.
          info={{ ...info, name: user.name ?? '', email: user.email, photo: user.photo ?? null }}
          onSave={async (next) => {
            await save.mutateAsync(next)
            updateUser({ name: next.name.trim(), photo: next.photo ?? undefined })
          }}
        />
      )}
    </QueryState>
  )
}

function SystemTab() {
  const save = useSaveSystemSettings()
  return (
    <QueryState query={useSystemSettings()} label="your settings">
      {({ saved, standard, choices }) => (
        <SystemForm settings={saved} standard={standard} choices={choices} onSave={save.mutateAsync} />
      )}
    </QueryState>
  )
}

function ProposalsTab() {
  const save = useSaveProposalBranding()
  return (
    <QueryState query={useProposalBranding()} label="your settings">
      {({ saved, standard }) => (
        <BrandingForm branding={saved} standard={standard} onSave={save.mutateAsync} />
      )}
    </QueryState>
  )
}

const list = (children: ReactNode) => <Box sx={{ width: '100%', maxWidth: 'lg', mx: 'auto' }}>{children}</Box>

function RolesTab() {
  return list(
    <QueryState query={useRoles()} label="roles">
      {(roles) => <RolesTable roles={roles} />}
    </QueryState>,
  )
}

function UsersTab() {
  const { edit, editor } = useUserEditor()
  return list(
    <>
      <QueryState query={useUsers()} label="users">
        {(users) => <UsersTable users={users} onEdit={edit} />}
      </QueryState>
      {editor}
    </>,
  )
}
