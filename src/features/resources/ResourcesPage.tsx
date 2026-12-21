import { useResources } from '../../api/resources'
import { QueryState } from '../../components/data'
import { ResourcesView } from './ResourcesView'

export function ResourcesPage() {
  return (
    <QueryState query={useResources()} label="resources">
      {(resources) => <ResourcesView resources={resources} />}
    </QueryState>
  )
}
