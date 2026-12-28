import type { Site } from '../../api/types'
import { NameList } from '../../components/data'

/** The sites an action will change. */
export function SiteNames({ sites }: { sites: Site[] }) {
  return <NameList label="Sites" items={sites.map((s) => ({ id: s.siteNumber, name: s.name }))} />
}
