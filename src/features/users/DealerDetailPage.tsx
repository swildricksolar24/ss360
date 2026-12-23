import { Navigate, useParams } from 'react-router'
import { useDealer } from '../../api/users'
import { QueryState } from '../../components/data'
import { useRole } from '../auth/signedInUser'
import { DealerDetailView } from './DealerDetailView'
import { useDealerOffice } from './useDealerOffice'

/** /users/:userId, for the office. A dealer's own Users page opens people in a window instead. */
export function DealerDetailPage() {
  const { userId = '' } = useParams()
  return useRole() === 'Dealer' ? <Navigate to="/users" replace /> : <Detail userId={userId} />
}

function Detail({ userId }: { userId: string }) {
  const { office, windows } = useDealerOffice()
  return (
    <>
      <QueryState query={useDealer(userId)} label="this user">
        {(detail) => <DealerDetailView detail={detail} office={office} />}
      </QueryState>
      {windows}
    </>
  )
}
