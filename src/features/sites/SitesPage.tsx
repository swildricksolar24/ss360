import { useState } from 'react'
import { useSites } from '../../api/sites'
import { QueryState } from '../../components/data'
import { useRole } from '../auth/signedInUser'
import { SitesView } from './SitesView'
import { useSiteEditor } from './useSiteEditor'

const nothing: ReadonlySet<string> = new Set()

export function SitesPage() {
  const forOffice = useRole() !== 'Dealer'
  const [selected, setSelected] = useState(nothing)
  const { editor, windows } = useSiteEditor((changed) =>
    setSelected((ticked) => new Set([...ticked].filter((number) => !changed.includes(number)))),
  )
  return (
    <>
      <QueryState query={useSites()} label="sites">
        {(sites) => (
          <SitesView
            sites={sites}
            editor={editor}
            forOffice={forOffice}
            selected={selected}
            onSelectedChange={setSelected}
          />
        )}
      </QueryState>
      {windows}
    </>
  )
}
