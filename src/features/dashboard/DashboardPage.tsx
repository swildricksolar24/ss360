import Add from '@mui/icons-material/Add'
import type { ReactNode } from 'react'
import { useDashboard } from '../../api/dashboard'
import { useDrmDashboard, useOfficeDashboard } from '../../api/orders'
import { QueryState } from '../../components/data'
import { AddAccountButton } from '../accounts/AddAccountButton'
import { useRole, useSignedInUser } from '../auth/signedInUser'
import { useOrderOffice } from '../orders/useOrderOffice'
import { useProposalOffice } from '../proposals/useProposalOffice'
import type { Role } from '../auth/sampleAccounts'
import { DashboardView } from './DashboardView'
import { DrmDashboardView } from './DrmDashboardView'
import { OrderDashboardView } from './OrderDashboardView'
import { RecordSearch } from './RecordSearch'

const dashboards: Record<Role, () => ReactNode> = {
  Dealer: DealerDashboard,
  'Order Processor Admin': OrderDashboard,
  DRM: DrmDashboard,
}

/** Landing page after sign-in. */
export function DashboardPage() {
  const Dashboard = dashboards[useRole()]
  return <Dashboard />
}

function DealerDashboard() {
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

function OrderDashboard() {
  const { office, windows } = useOrderOffice()
  const { proposalOffice, windows: proposalWindows } = useProposalOffice()
  return (
    <>
      <QueryState query={useOfficeDashboard()} label="the dashboard">
        {(data) => <OrderDashboardView data={data} office={office} proposalOffice={proposalOffice} />}
      </QueryState>
      {windows}
      {proposalWindows}
    </>
  )
}

function DrmDashboard() {
  const { office, windows } = useOrderOffice()
  const { proposalOffice, windows: proposalWindows } = useProposalOffice()
  return (
    <>
      <QueryState query={useDrmDashboard()} label="the dashboard">
        {(data) => (
          <DrmDashboardView
            data={data}
            search={<RecordSearch />}
            office={office}
            proposalOffice={proposalOffice}
          />
        )}
      </QueryState>
      {windows}
      {proposalWindows}
    </>
  )
}
