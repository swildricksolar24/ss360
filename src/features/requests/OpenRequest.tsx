import { useDesignRequest } from '../../api/requests'
import { RequestPanel, type RequestPanelProps } from './RequestPanel'

/** A design request's side panel, with its answers loaded. */
export function OpenRequest(props: Omit<RequestPanelProps, 'query'>) {
  return <RequestPanel {...props} query={useDesignRequest(props.requestNumber)} />
}
