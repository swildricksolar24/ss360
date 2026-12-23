import { useSalesReport } from '../../api/reports'
import { QueryState } from '../../components/data'
import { useRole } from '../auth/signedInUser'
import { ReportsView } from './ReportsView'

export function ReportsPage() {
  const role = useRole()
  return (
    <QueryState query={useSalesReport()} label="the sales report">
      {(report) => <ReportsView report={report} forOffice={role !== 'Dealer'} forDrm={role === 'DRM'} />}
    </QueryState>
  )
}
