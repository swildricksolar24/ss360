import { useLocation } from 'react-router'
import { useDashboard } from '../../api/dashboard'
import { QueryState } from '../../components/data'
import type { SignInState } from '../auth/sampleAccounts'
import { DashboardView } from './DashboardView'

/** Landing page after sign-in. */
export function DashboardPage() {
  const user = useLocation().state as SignInState | null
  const firstName = user?.name?.split(' ')[0]
  const query = useDashboard()
  return (
    <QueryState query={query} label="the dashboard">
      {(data) => <DashboardView data={data} firstName={firstName} />}
    </QueryState>
  )
}
