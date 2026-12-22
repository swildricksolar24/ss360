import Add from '@mui/icons-material/Add'
import { useDashboard } from '../../api/dashboard'
import { QueryState } from '../../components/data'
import { AddAccountButton } from '../accounts/AddAccountButton'
import { useSignedInUser } from '../auth/signedInUser'
import { DashboardView } from './DashboardView'

/** Landing page after sign-in. */
export function DashboardPage() {
  const firstName = useSignedInUser().name?.split(' ')[0]
  const query = useDashboard()
  return (
    <QueryState query={query} label="the dashboard">
      {(data) => (
        <DashboardView data={data} firstName={firstName} actions={<AddAccountButton startIcon={<Add />} />} />
      )}
    </QueryState>
  )
}
