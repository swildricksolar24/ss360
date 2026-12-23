import { useSites } from '../../api/sites'
import { QueryState } from '../../components/data'
import { useRole } from '../auth/signedInUser'
import { SitesView } from './SitesView'
import { useSiteOffice } from './useSiteOffice'

export function SitesPage() {
  const forOffice = useRole() !== 'Dealer'
  const { office, windows } = useSiteOffice()
  return (
    <>
      <QueryState query={useSites()} label="sites">
        {(sites) => <SitesView sites={sites} office={forOffice ? office : undefined} />}
      </QueryState>
      {windows}
    </>
  )
}
