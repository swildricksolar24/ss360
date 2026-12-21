import { useSales } from '../../api/sales'
import { QueryState } from '../../components/data'
import { SalesView } from './SalesView'

export function SalesPage() {
  return (
    <QueryState query={useSales()} label="commissions">
      {(data) => <SalesView data={data} />}
    </QueryState>
  )
}
