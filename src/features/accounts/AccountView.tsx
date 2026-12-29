import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import type { Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { AccountContact } from '../../api/accounts'
import type { FindUtilities } from '../../api/sites'
import type {
  AccountDetail,
  NewDesignRequest,
  NewSite,
  NewSurveyRequest,
  Site,
  SiteStatus,
} from '../../api/types'
import { ConfirmDialog, useNotYetBuilt } from '../../components/data'
import { visuallyHiddenSx } from '../../components/form/fieldLayout'
import { accountPath } from '../../lib/paths'
import { DesignRequestDialog } from '../requests/DesignRequestDialog'
import { SurveyRequestDialog } from '../requests/SurveyRequestDialog'
import { AddSiteDialog } from '../sites/AddSiteDialog'
import { SiteStatusDialog } from '../sites/SiteStatusDialog'
import { AccountAddDialog, type AccountAddition, type AccountAdditions } from './AccountAddDialog'
import { AccountHeader, type AccountRequest } from './AccountHeader'
import { AccountSection } from './AccountSection'
import { AccountTable } from './AccountTables'
import { EditContactDialog } from './EditContactDialog'
import { AccountRequestsProvider } from './accountRequests'
import { leadStatusHistory, siteDetail, siteNeedsYou } from './accountSites'
import { accountTableTabs, tableAnchor, type AccountTab } from './accountTabs'
import { detailSectionAnchor, isDetailSection } from './detailSections'
import { goToSection } from './useSectionOnScreen'
import { SitePicker } from './SitePicker'
import { addSiteRequest } from './SiteSwitch'

export interface AccountViewProps {
  detail: AccountDetail
  /** Which part of the account the address names: List, or a part of the single page to start at. */
  tab: AccountTab
  /** A Details card the address asks for (…&edit=utility), to start at. */
  editing?: string | null
  /** The site on screen, for accounts with more than one. */
  siteNumber: string
  /** Sends a design request for one of the sites. */
  onDesignRequest: (request: NewDesignRequest) => Promise<void>
  /** Asks for a survey of one of the sites. */
  onSurveyRequest: (request: NewSurveyRequest) => Promise<void>
  findUtilities: FindUtilities
  /** Saves the name, email and phone from the edit button beside the name. Left out for a DRM. */
  onUpdateContact?: (contact: AccountContact) => Promise<void>
  /** Changes the site's lead status, from the window behind it in the top card. Left out for a DRM. */
  onLeadStatus?: (siteNumber: string, status: SiteStatus, notes: string) => Promise<void>
  /** The permit office for the site on screen, once its details have loaded. */
  ahj?: string
  /** Adds a site to the account and returns it. */
  onAddSite: (site: NewSite) => Promise<Site>
  /** Saves what the tabs' "Add" buttons add. */
  onAdd: AccountAdditions
  /** Emails a referral can't use, because someone already has them. */
  takenEmails: readonly string[]
  /** The site's own card and everything on file for it, which loads on its own. */
  projectDetails: (site: Site, siteLabel?: string) => ReactNode
  /** One of the site's proposals or orders, shown on its tab in place of the list. */
  record?: ReactNode
  /** Takes the place of the account's own card, e.g. an order's facts. */
  card?: ReactNode
  /** For the office, which can also mark a site's survey complete. */
  onSurveyComplete?: (site: { siteNumber: string }) => Promise<void>
  /** For the office and the DRM, who don't send design requests. */
  forOffice?: boolean
  /** For a DRM, who can't add sites or referrals. */
  forDrm?: boolean
}

/**
 * One account: who it is and what can be started from here, then everything about it on one scrolling
 * page: the site's Details cards, always open to edit, then its tables (proposals, orders, files, notes,
 * activity) and the account's (contacts, referrals). <AccountMenu> in the page frame takes you to each
 * part; the address (/accounts/:account/:tab) says which to start at. An account with several sites
 * shows one at a time; the site switch in the account menu (on phones, the property address in the top
 * card) switches between them, and List (its own page) shows them all. Files, notes, activity, contacts
 * and referrals belong to the whole account.
 */
export function AccountView({
  detail: whole,
  tab,
  editing,
  siteNumber,
  onDesignRequest,
  onSurveyRequest,
  findUtilities,
  onAddSite,
  onUpdateContact,
  onLeadStatus,
  ahj,
  onAdd,
  takenEmails,
  projectDetails,
  record,
  card,
  onSurveyComplete,
  forOffice = onSurveyComplete !== undefined,
  forDrm = false,
}: AccountViewProps) {
  const detail = siteDetail(whole, siteNumber)
  const { account, sites } = detail
  const several = whole.sites.length > 1
  const siteAddress = sites[0]?.address.split(',')[0]
  const { show, notice } = useNotYetBuilt()
  const [requesting, setRequesting] = useState<AccountRequest | 'contact' | 'lead status' | null>(null)
  const [adding, setAdding] = useState<AccountAddition | null>(null)
  const navigate = useNavigate()
  const location = useLocation()
  // On a computer the account menu has the site switch, so the top card leaves it out.
  const smallScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'), { noSsr: true })
  const handed = location.state as { notice?: string; request?: string } | null
  // A form that was just left can hand over a message, e.g. "Project details saved."
  const handedOver = handed?.notice
  // The account menu's Add Site asks for the form this way.
  const askedToAdd = handed?.request === addSiteRequest && !forDrm
  const [done, setDone] = useState<string | null>(null)
  const [received, setReceived] = useState<string>()
  if (handedOver !== received) {
    setReceived(handedOver)
    if (handedOver) setDone(handedOver)
  }
  if (askedToAdd && requesting !== 'site') setRequesting('site')
  const top = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)

  // Shown once: reloading the page shouldn't bring the message back.
  useEffect(() => {
    if (handedOver || askedToAdd) void navigate(location.pathname + location.search, { replace: true })
  }, [handedOver, askedToAdd, navigate, location.pathname, location.search])

  // The page starts at the part the address names: a table, a Details card (…#details-utility, or
  // …&edit=utility from before), or the top, breadcrumb and all. The Details cards load on their own and
  // push the tables down, so it looks again once they're in. Switching sites doesn't move the page.
  const hash = location.hash.slice(1)
  const startCard = isDetailSection(editing) ? editing : editing ? 'address' : undefined
  const startAt =
    record || tab === 'sites'
      ? undefined
      : hash || (startCard ? detailSectionAnchor(startCard) : tab === 'details' ? '' : tableAnchor(tab))
  useEffect(() => {
    if (startAt === undefined) {
      const start = content.current?.getBoundingClientRect().top ?? 0
      if (start < 0 || start > window.innerHeight / 2) content.current?.scrollIntoView?.({ block: 'start' })
      return
    }
    const go = () =>
      startAt
        ? goToSection(startAt, { smooth: false, focus: false })
        : top.current?.closest('main')?.scrollTo?.({ top: 0 })
    go()
    const again = window.setTimeout(go, 500)
    return () => window.clearTimeout(again)
  }, [startAt])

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
      {card ?? (
        <AccountHeader
          account={account}
          site={sites[0]}
          ahj={ahj}
          onEditContact={onUpdateContact && (() => setRequesting('contact'))}
          onEditLeadStatus={onLeadStatus && (() => setRequesting('lead status'))}
          picker={
            sites.length > 0 &&
            smallScreen && (
              <SitePicker
                sites={whole.sites}
                picked={siteNumber}
                onPick={(site) =>
                  // Leaving a proposal or order for another site can be undone with Back.
                  void navigate(accountPath(account.accountNumber, tab, several ? site : undefined), {
                    replace: !record,
                  })
                }
                needsYou={(site) => siteNeedsYou(whole, site)}
              />
            )
          }
          onRequest={setRequesting}
          onNotBuilt={show}
          forOffice={forOffice || forDrm}
          canAddSite={!forDrm}
          surveyComplete={onSurveyComplete !== undefined}
        />
      )}
      <Box
        ref={content}
        sx={{
          scrollMarginTop: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: { xs: 2, lg: 3 },
          minWidth: 0,
          flexGrow: 1,
        }}
      >
        {record ? (
          <AccountRequestsProvider value={setRequesting}>{record}</AccountRequestsProvider>
        ) : tab === 'sites' ? (
          <AccountTable
            tab="sites"
            detail={whole}
            onAdd={setAdding}
            onAddSite={forDrm ? undefined : () => setRequesting('site')}
          />
        ) : (
          <>
            {sites[0] ? (
              projectDetails(sites[0], several ? siteAddress : undefined)
            ) : (
              <AccountSection
                id={detailSectionAnchor('address')}
                title="Site Address"
                action={
                  !forDrm && (
                    // The header's Add Site is the main one.
                    <Button variant="outlined" onClick={() => setRequesting('site')}>
                      Add Site
                    </Button>
                  )
                }
              >
                <Typography color="textSecondary">No sites yet. Add one to start a proposal.</Typography>
              </AccountSection>
            )}
            {accountTableTabs.map(({ id }) => (
              <Box key={id} id={tableAnchor(id)} tabIndex={-1} sx={{ scrollMarginTop: 24, outline: 'none' }}>
                <AccountTable
                  tab={id}
                  // Another site starts with its own search, filters and checked rows.
                  key={siteNumber}
                  detail={detail}
                  siteLabel={several ? siteAddress : undefined}
                  onAdd={setAdding}
                  canAddReferral={!forDrm}
                />
              </Box>
            ))}
          </>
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
      {requesting === 'survey complete' && sites[0] && onSurveyComplete && (
        <ConfirmDialog
          title="Site Survey Complete"
          confirmLabel="Mark Complete"
          failedMessage="Couldn't mark the survey complete. Check your connection and try again."
          onConfirm={async () => {
            await onSurveyComplete({ siteNumber: sites[0].siteNumber })
            setDone(`Site survey marked complete for ${siteAddress}.`)
          }}
          onClose={() => setRequesting(null)}
        >
          <Typography>The Account Rep will be told that the survey of {siteAddress} is complete.</Typography>
        </ConfirmDialog>
      )}
      {requesting === 'contact' && onUpdateContact && (
        <EditContactDialog
          account={account}
          onSubmit={async (contact) => {
            await onUpdateContact(contact)
            setRequesting(null)
            setDone('Contact information saved.')
          }}
          onClose={() => setRequesting(null)}
        />
      )}
      {requesting === 'lead status' && sites[0] && onLeadStatus && (
        <SiteStatusDialog
          sites={[sites[0]]}
          noun="Lead Status"
          history={leadStatusHistory(whole, sites[0].siteNumber)}
          onSave={async (status, notes) => {
            await onLeadStatus(sites[0].siteNumber, status, notes)
            setRequesting(null)
            setDone(`${siteAddress} is now ${status}.`)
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
      {adding && (
        <AccountAddDialog
          adding={adding}
          customer={account.name}
          takenEmails={takenEmails}
          save={onAdd}
          onAdded={(message) => {
            setAdding(null)
            setDone(message)
          }}
          onClose={() => setAdding(null)}
        />
      )}
      <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
    </Box>
  )
}
