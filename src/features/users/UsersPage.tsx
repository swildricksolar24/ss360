import { useUsers } from '../../api/users'
import { QueryState } from '../../components/data'
import { UsersView } from './UsersView'

export function UsersPage() {
  return (
    <QueryState query={useUsers()} label="users">
      {(users) => <UsersView users={users} />}
    </QueryState>
  )
}
