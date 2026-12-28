import { useRole } from '../auth/signedInUser'
import { processesOrders } from '../auth/sampleAccounts'
import { MyRequestsPage } from './MyRequestsPage'
import { RequestsPage } from './RequestsPage'

/** /requests: the office works every dealer's requests; a dealer sees their own. */
export function RequestsSection() {
  return processesOrders(useRole()) ? <RequestsPage /> : <MyRequestsPage />
}
