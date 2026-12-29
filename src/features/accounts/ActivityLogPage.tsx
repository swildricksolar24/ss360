import ArrowBack from '@mui/icons-material/ArrowBack'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import { Link as RouterLink, useParams, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import type { AccountDetail } from '../../api/types'
import { QueryState, SectionTitle } from '../../components/data'
import { accountPath } from '../../lib/paths'
import { accountCardPadding } from './accountCard'
import { ActivityLogTable } from './AccountTables'
import { siteDetail, siteOnScreen } from './accountSites'
import { AccountScreen } from './AccountScreen'

/** Everything done on the site, on a page of its own, from the Activity Log's "View Full List". */
export function ActivityLogPage() {
  const { accountNumber = '' } = useParams()
  const site = useSearchParams()[0].get('site')
  return (
    <AccountScreen
      accountNumber={accountNumber}
      tab="activity"
      site={site}
      record={{ content: <FullActivityLog accountNumber={accountNumber} site={site} /> }}
    />
  )
}

function FullActivityLog({ accountNumber, site }: { accountNumber: string; site: string | null }) {
  return (
    <QueryState query={useAccount(accountNumber)} label="the activity log">
      {(detail) => <ActivityLogView detail={detail} siteNumber={siteOnScreen(detail, site)} />}
    </QueryState>
  )
}

/** The full Activity Log of one of the account's sites, with the way back to the account page. */
export function ActivityLogView({ detail, siteNumber }: { detail: AccountDetail; siteNumber: string }) {
  const { accountNumber } = detail.account
  const back = accountPath(accountNumber, 'activity', detail.sites.length > 1 ? siteNumber : undefined)
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
      <Box sx={{ px: accountCardPadding, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <SectionTitle title="Activity Log" />
        </Box>
        <Button component={RouterLink} to={back} startIcon={<ArrowBack />}>
          Back to Account
        </Button>
      </Box>
      <ActivityLogTable activity={siteDetail(detail, siteNumber).activity} full />
    </Box>
  )
}
