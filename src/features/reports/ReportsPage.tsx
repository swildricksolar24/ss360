import { useSalesReport } from '../../api/reports'
import { QueryState } from '../../components/data'
import { ReportsView } from './ReportsView'

export function ReportsPage() {
  return (
    <QueryState query={useSalesReport()} label="the sales report">
      {(report) => <ReportsView report={report} />}
    </QueryState>
  )
}
