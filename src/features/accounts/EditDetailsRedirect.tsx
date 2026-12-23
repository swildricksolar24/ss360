import { Navigate, useParams, useSearchParams } from 'react-router'
import { accountPath, projectDetailsPath } from '../../lib/paths'

/** Editing a site's details used to be its own page (…/details/edit). Old links open it on Details. */
export function EditDetailsRedirect() {
  const { accountNumber = '' } = useParams()
  const site = useSearchParams()[0].get('site')
  return (
    <Navigate
      to={site ? projectDetailsPath(accountNumber, site) : accountPath(accountNumber, 'details')}
      replace
    />
  )
}
