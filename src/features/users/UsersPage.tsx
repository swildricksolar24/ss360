import { useDealers, useUsers } from '../../api/users'
import { QueryState } from '../../components/data'
import { useRole } from '../auth/signedInUser'
import { AddUserButton } from './AddUserButton'
import { DealersView } from './DealersView'
import { useDealerOffice } from './useDealerOffice'
import { UsersView } from './UsersView'
import { useUserEditor } from './useUserEditor'

/** The dealer's own team, or for the office everyone who runs a dealership. */
export function UsersPage() {
  return useRole() === 'Dealer' ? <Team /> : <Dealers />
}

function Team() {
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

function Dealers() {
  const { office, windows } = useDealerOffice()
  return (
    <>
      <QueryState query={useDealers()} label="users">
        {(dealers) => <DealersView dealers={dealers} office={office} />}
      </QueryState>
      {windows}
    </>
  )
}
