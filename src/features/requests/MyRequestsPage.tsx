import { useSearchParams } from 'react-router'
import { useDesignRequest, useMyRequests } from '../../api/requests'
import { QueryState } from '../../components/data'
import { MyRequestsView } from './MyRequestsView'
import { RequestPanel } from './RequestPanel'

/** /requests for a dealer. `?request=:requestNumber` opens that request's panel. */
export function MyRequestsPage() {
  const [params, setParams] = useSearchParams()
  const open = params.get('request')
  return (
    <>
      <QueryState query={useMyRequests()} label="requests">
        {(requests) => <MyRequestsView requests={requests} />}
      </QueryState>
      {open && (
        <OpenRequest key={open} requestNumber={open} onClose={() => setParams({}, { replace: true })} />
      )}
    </>
  )
}

function OpenRequest({ requestNumber, onClose }: { requestNumber: string; onClose: () => void }) {
  return (
    <RequestPanel requestNumber={requestNumber} query={useDesignRequest(requestNumber)} onClose={onClose} />
  )
}
