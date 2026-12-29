import Box from '@mui/material/Box'
import { useParams, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import type { AccountDetail } from '../../api/types'
import { QueryState, SectionTitle } from '../../components/data'
import { accountCardPadding } from './accountCard'
import { ActivityLogTable } from './AccountTables'
import { siteDetail, siteOnScreen } from './accountSites'
import { AccountScreen } from './AccountScreen'

/** Everything done on the site, on a page of its own, near the top of the account menu. */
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

/** The full Activity Log of one of the account's sites. */
export function ActivityLogView({ detail, siteNumber }: { detail: AccountDetail; siteNumber: string }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
      <Box sx={{ px: accountCardPadding }}>
        <SectionTitle title="Activity Log" />
      </Box>
      <ActivityLogTable activity={siteDetail(detail, siteNumber).activity} />
    </Box>
  )
}
