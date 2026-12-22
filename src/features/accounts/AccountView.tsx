import Box from '@mui/material/Box'
import Snackbar from '@mui/material/Snackbar'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { FindUtilities } from '../../api/sites'
import type { AccountDetail, NewDesignRequest, NewSite, NewSurveyRequest, Site } from '../../api/types'
import { PageTabs, useNotYetBuilt } from '../../components/data'
import { visuallyHiddenSx } from '../../components/form/fieldLayout'
import { accountPath } from '../../lib/paths'
import { DesignRequestDialog } from '../requests/DesignRequestDialog'
import { SurveyRequestDialog } from '../requests/SurveyRequestDialog'
import { AddSiteDialog } from '../sites/AddSiteDialog'
import { AccountDetailsTab } from './AccountDetailsTab'
import { AccountHeader, type AccountRequest } from './AccountHeader'
import { AccountTable } from './AccountTables'
import { siteDetail, siteNeedsYou } from './accountSites'
import { accountTabs, type AccountTab } from './accountTabs'
import { SitePicker } from './SitePicker'

export interface AccountViewProps {
  detail: AccountDetail
  /** The tab the address names. */
  tab: AccountTab
  /** The site on screen, for accounts with more than one. */
  siteNumber: string
  /** Sends a design request for one of the sites. */
  onDesignRequest: (request: NewDesignRequest) => Promise<void>
  /** Asks for a survey of one of the sites. */
  onSurveyRequest: (request: NewSurveyRequest) => Promise<void>
  findUtilities: FindUtilities
  /** Adds a site to the account and returns it. */
  onAddSite: (site: NewSite) => Promise<Site>
  /** The Details cards with everything on file for a site, which load on their own. */
  projectDetails: (site: Site) => ReactNode
}

/**
 * One account: who it is and what can be started from here, then the live portal's eight tabs. Each
 * tab has its own address (/accounts/:account/:tab). An account with several sites shows one at a
 * time; the property address in the top card switches between them. Files, notes, activity, contacts and referrals belong to
 * the whole account.
 */
export function AccountView({
  detail: whole,
  tab,
  siteNumber,
  onDesignRequest,
  onSurveyRequest,
  findUtilities,
  onAddSite,
  projectDetails,
}: AccountViewProps) {
  const detail = siteDetail(whole, siteNumber)
  const { account, sites } = detail
  const several = whole.sites.length > 1
  const siteAddress = sites[0]?.address.split(',')[0]
  const { show, notice } = useNotYetBuilt()
  const [requesting, setRequesting] = useState<AccountRequest | null>(null)
  const navigate = useNavigate()
  const location = useLocation()
  // A page that was just left can hand over a message, e.g. "Project details saved."
  const handedOver = (location.state as { notice?: string } | null)?.notice
  const [done, setDone] = useState<string | null>(handedOver ?? null)
  const top = useRef<HTMLDivElement>(null)
  const nav = useRef<HTMLDivElement>(null)
  const openedOn = useRef(tab)
  const pathTo = (id: AccountTab, site = siteNumber) =>
    accountPath(account.accountNumber, id, several ? site : undefined)

  // Shown once: reloading the page shouldn't bring the message back.
  useEffect(() => {
    if (handedOver) void navigate(location.pathname + location.search, { replace: true })
  }, [handedOver, navigate, location.pathname, location.search])

  // A link to a tab starts at the tabs, so what it's about is in view. Details starts at the top.
  // Changing tabs or sites afterwards doesn't move the page.
  useEffect(() => {
    const start = openedOn.current === 'details' ? top.current : nav.current
    start?.scrollIntoView?.({ block: 'start' })
  }, [])

  const needChanges = detail.orders.some((o) => o.orderStatus === 'Requires Attention')

  return (
    <Box
      ref={top}
      sx={{
        scrollMarginTop: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: { xs: 2, lg: 3 },
        minWidth: 0,
      }}
    >
      <AccountHeader
        account={account}
        siteNumber={siteNumber}
        picker={
          sites.length > 0 && (
            <SitePicker
              sites={whole.sites}
              picked={siteNumber}
              onPick={(site) => void navigate(pathTo(tab, site), { replace: true })}
              needsYou={(site) => siteNeedsYou(whole, site)}
            />
          )
        }
        onRequest={setRequesting}
        onNotBuilt={show}
      />
      <Box ref={nav} sx={{ scrollMarginTop: 8 }}>
        <PageTabs
          label="Account"
          compact
          panelId="account-panel"
          value={tab}
          tabs={accountTabs.map(({ id, label }) => ({
            value: id,
            label,
            to: pathTo(id),
            count: id === 'details' ? undefined : detail[id].length,
            warning: id === 'orders' && needChanges ? 'needs changes' : undefined,
          }))}
        />
      </Box>
      <Box
        role="tabpanel"
        id="account-panel"
        aria-labelledby="account-panel-tab"
        sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, lg: 3 }, minWidth: 0 }}
      >
        {tab !== 'details' ? (
          <AccountTable
            tab={tab}
            // Another site or tab starts with its own search, filters and checked rows.
            key={`${tab} ${siteNumber}`}
            detail={detail}
            siteLabel={several ? siteAddress : undefined}
            onNotBuilt={show}
          />
        ) : (
          <AccountDetailsTab
            detail={detail}
            siteLabel={several ? siteAddress : undefined}
            onAddSite={() => setRequesting('site')}
            projectDetails={projectDetails}
          />
        )}
      </Box>
      {several && (
        <Box role="status" sx={visuallyHiddenSx}>
          Showing {siteAddress}
        </Box>
      )}
      {notice}
      {requesting === 'design' && sites[0] && (
        <DesignRequestDialog
          customer={account.name}
          site={sites[0]}
          onSubmit={async (request) => {
            await onDesignRequest(request)
            setRequesting(null)
            setDone(`Design request sent for ${siteAddress}.`)
          }}
          onClose={() => setRequesting(null)}
        />
      )}
      {requesting === 'survey' && sites[0] && (
        <SurveyRequestDialog
          customer={account.name}
          site={sites[0]}
          onSubmit={async (request) => {
            await onSurveyRequest(request)
            setRequesting(null)
            setDone(`Site survey request sent for ${siteAddress}.`)
          }}
          onClose={() => setRequesting(null)}
        />
      )}
      {requesting === 'site' && (
        <AddSiteDialog
          customer={account.name}
          accountNumber={account.accountNumber}
          findUtilities={findUtilities}
          onSubmit={async (added) => {
            const site = await onAddSite(added)
            setRequesting(null)
            setDone(`${site.address.split(',')[0]} added.`)
            void navigate(accountPath(account.accountNumber, 'details', site.siteNumber))
          }}
          onClose={() => setRequesting(null)}
        />
      )}
      <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
    </Box>
  )
}
