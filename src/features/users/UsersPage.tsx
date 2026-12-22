import { useUsers } from '../../api/users'
import { QueryState } from '../../components/data'
import { AddUserButton } from './AddUserButton'
import { UsersView } from './UsersView'
import { useUserEditor } from './useUserEditor'

export function UsersPage() {
  const { edit, editor } = useUserEditor()
  return (
    <>
      <QueryState query={useUsers()} label="users">
        {(users) => <UsersView users={users} onEdit={edit} actions={<AddUserButton />} />}
      </QueryState>
      {editor}
    </>
  )
}
