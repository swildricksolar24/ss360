import { useSites } from '../../api/sites'
import { QueryState } from '../../components/data'
import { SitesView } from './SitesView'

export function SitesPage() {
  return (
    <QueryState query={useSites()} label="sites">
      {(sites) => <SitesView sites={sites} />}
    </QueryState>
  )
}
