import { useState } from 'react'
import type { PortalUser, UserStatus } from '../../api/types'
import { SelectFilter } from '../../components/data'

type StatusFilter = 'All' | UserStatus
const options = (['All', 'Active', 'Inactive', 'Locked'] as const).map((value) => ({ value, label: value }))
/** What the lists open on, and go back to with "Clear All", as on live. */
const first: StatusFilter = 'Active'

/** Live's status dropdown for a list of users. Spread the result on its <DataTable>. */
export function useUserStatusFilter<T extends PortalUser>(users: T[]) {
  const [status, setStatus] = useState<StatusFilter>(first)
  return {
    rows: users.filter((u) => status === 'All' || u.status === status),
    allRows: users,
    filters: <SelectFilter label="Status" value={status} options={options} onChange={setStatus} />,
    filtersActive: status !== first,
    onClearFilters: () => setStatus(first),
  }
}
