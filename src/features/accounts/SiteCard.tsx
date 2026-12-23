import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import type { Ref } from 'react'
import { Link as RouterLink } from 'react-router'
import type { ProjectDetails, Site } from '../../api/types'
import { RequiredNote } from '../../components/form'
import { projectDetailsPath } from '../../lib/paths'
import { AccountSection, Facts, type FactsProps } from './AccountSection'

export interface SiteCardProps {
  site: Site
  /** Which site this is about, for accounts with several. */
  siteLabel?: string
  /** Adds the address. Left out until it has loaded. */
  details?: ProjectDetails
  /** The "Edit details" button. */
  editRef?: Ref<HTMLAnchorElement>
}

/**
 * The site's name and address, with the way in to change what is on file for it. Its number, status and
 * rep are at the top of the page.
 */
export function SiteCard({ site, siteLabel, details: d, editRef }: SiteCardProps) {
  const company: FactsProps['items'] =
    d && site.type === 'Commercial' ? [['Site Company Name', d.companyName, 'full']] : []
  return (
    <AccountSection
      title="Site address"
      aside={siteLabel}
      action={
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 2, rowGap: 1 }}>
          <RequiredNote />
          <Button
            size="small"
            variant="outlined"
            component={RouterLink}
            ref={editRef}
            to={projectDetailsPath(site.accountNumber, site.siteNumber)}
          >
            Edit details
          </Button>
        </Box>
      }
    >
      {d && (
        <Facts
          columns={3}
          required={['Site Company Name', 'Address', 'City', 'State', 'Zip']}
          items={[
            ...company,
            ['Site Name', d.siteName, 'full'],
            ['Address', d.address, 2],
            ['Unit #', d.unit],
            ['City', d.city],
            ['State', d.state],
            ['Zip', d.zip],
            ['County', d.county],
            ['AHJ (permit office)', d.ahj, 2],
          ]}
        />
      )}
    </AccountSection>
  )
}
