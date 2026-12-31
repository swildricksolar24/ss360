import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { PageHeader } from '../../components/data'
import { UsersTable, type UsersTableProps } from './UsersTable'

/** The dealer's team. */
export function UsersView({ users, onEdit, actions }: UsersTableProps & { actions?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <PageHeader title="Users" count={users.length} actions={actions} />
      <UsersTable users={users} onEdit={onEdit} />
    </Box>
  )
}
