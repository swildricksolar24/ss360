import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useDesignRequest, useDesignRequestActions, useDesignRequests } from '../../api/requests'
import { ConfirmDialog, QueryState } from '../../components/data'
import { useSignedInUser } from '../auth/signedInUser'
import { DesignRequestWindow } from './DesignRequestWindow'
import { RequestsView } from './RequestsView'

/** /requests?request=:requestNumber. The number opens that request's window. */
export function RequestsPage() {
  const [params, setParams] = useSearchParams()
  const { name, email } = useSignedInUser()
  const me = name ?? email
  const requests = useDesignRequests()
  const actions = useDesignRequestActions()
  const [canceling, setCanceling] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const open = params.get('request')
  const view = (requestNumber: string | null) =>
    setParams(requestNumber ? { request: requestNumber } : {}, { replace: requestNumber === null })

  const run = (action: Promise<unknown>, message: string) =>
    void action.then(
      () => setDone(message),
      () => setDone("That didn't work. Check your connection and try again."),
    )
  const start = (requestNumber: string) =>
    run(actions.start(requestNumber), 'Design started. The request is now in progress.')

  return (
    <>
      <QueryState query={requests} label="requests">
        {(all) => (
          <RequestsView
            requests={all}
            me={me}
            onView={view}
            onStart={start}
            onAssign={({ requestNumber, designer }) =>
              run(
                actions.assign(requestNumber),
                designer === me ? 'Successfully unassigned from you.' : 'Successfully assigned to you.',
              )
            }
            onCancel={setCanceling}
          />
        )}
      </QueryState>
      {open && (
        <OpenRequest
          key={open}
          requestNumber={open}
          onStart={() => start(open)}
          onCancelRequest={() => setCanceling(open)}
          onClose={() => view(null)}
        />
      )}
      {canceling && (
        <ConfirmDialog
          title="Cancel Design Request"
          confirmLabel="Proceed"
          closeLabel="Back"
          failedMessage="Couldn't cancel the request. Check your connection and try again."
          onConfirm={async () => {
            await actions.cancel(canceling)
            setDone('Design request canceled.')
          }}
          onClose={() => setCanceling(null)}
        >
          <Typography>
            You have elected to cancel this design request. This will send a notification to the Account Rep
            letting them know the design team will not be working on their request and mark it as cancelled.
          </Typography>
          <Typography>This cannot be undone. Do you want to proceed?</Typography>
        </ConfirmDialog>
      )}
      <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
    </>
  )
}

interface OpenRequestProps {
  requestNumber: string
  onStart: () => void
  onCancelRequest: () => void
  onClose: () => void
}

function OpenRequest(props: OpenRequestProps) {
  return <DesignRequestWindow {...props} query={useDesignRequest(props.requestNumber)} />
}
