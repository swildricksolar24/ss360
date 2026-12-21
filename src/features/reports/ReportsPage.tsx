import { useSalesReport } from '../../api/reports'
import { QueryState } from '../../components/data'
import { ReportsView } from './ReportsView'

export function ReportsPage() {
  return (
    <QueryState query={useSalesReport()} label="the sales report">
      {(rows) => <ReportsView rows={rows} />}
    </QueryState>
  )
}
