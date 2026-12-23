import { useSales } from '../../api/sales'
import { QueryState } from '../../components/data'
import { useRole } from '../auth/signedInUser'
import { SalesView } from './SalesView'

export function SalesPage() {
  const role = useRole()
  return (
    <QueryState query={useSales()} label="commissions">
      {(data) => <SalesView data={data} forOffice={role !== 'Dealer'} forDrm={role === 'DRM'} />}
    </QueryState>
  )
}
