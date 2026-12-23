import type { Theme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Site } from '../../api/types'
import { SiteChatView } from './SiteChatView'
import { useConversation } from './useConversation'

/** A site's own conversation with the Solar Topps team. Give it the site number as its key. */
export function SiteChat({ site }: { site: Site }) {
  const phone = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))
  const { room, notice } = useConversation(true, site.siteNumber)
  return (
    <>
      <SiteChatView {...room} address={site.address.split(',')[0]} phone={phone} />
      {notice}
    </>
  )
}
