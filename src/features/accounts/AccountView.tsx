import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import type { Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { AccountEdit } from '../../api/accounts'
import type { FindUtilities } from '../../api/sites'
import type {
  Account,
  AccountDetail,
  NewDesignRequest,
  NewSite,
  NewSurveyRequest,
  Site,
  SiteStatus,
} from '../../api/types'
import { ConfirmDialog, fillPageAttribute, fillPageSx, useNotYetBuilt } from '../../components/data'
import { visuallyHiddenSx } from '../../components/form/fieldLayout'
import { accountPath } from '../../lib/paths'
import { DesignRequestDialog } from '../requests/DesignRequestDialog'
import { SurveyRequestDialog } from '../requests/SurveyRequestDialog'
import { AddSiteDialog } from '../sites/AddSiteDialog'
import { SiteStatusDialog } from '../sites/SiteStatusDialog'
import { AccountAddDialog, type AccountAddition, type AccountAdditions } from './AccountAddDialog'
import { AccountHeader, type AccountRequest } from './AccountHeader'
import { AccountSection } from './AccountSection'
import type { RecordActions } from './AccountRecordPanel'
import { ActionBarSlotProvider } from '../../components/form'
import { AccountTable } from './AccountTables'
import { NotePopups } from './NotePopups'
import { EditAccountDialog } from './EditAccountDialog'
import { AccountRequestsProvider } from './accountRequests'
import { leadStatusHistory, siteDetail, siteNeedsYou } from './accountSites'
import { accountTableTabs, tableAnchor, type AccountTab } from './accountTabs'
import { detailSectionAnchor, detailSections, isDetailSection } from './detailSections'
import { belowHeader, headerSpaceVar, stickyHeaderAttribute } from './stickyHeader'
import { goToSection } from './useSectionOnScreen'
import { SitePicker } from './SitePicker'
import { addSiteRequest, deleteSiteRequest } from './SiteSwitch'
import { DeleteSiteDialog } from '../sites/DeleteSiteDialog'

export interface AccountViewProps {
  detail: AccountDetail
  /** Which part of the account the address names: List, or a part of the single page to start at. */
  tab: AccountTab
  /** A Details card the address asks for (…&edit=utility), to start at, or "account" for Edit Account. */
  editing?: string | null
  /** The site on screen, for accounts with more than one. */
  siteNumber: string
  /** Sends a design request for one of the sites. */
  onDesignRequest: (request: NewDesignRequest) => Promise<void>
  /** Asks for a survey of one of the sites. */
  onSurveyRequest: (request: NewSurveyRequest) => Promise<void>
  findUtilities: FindUtilities
  /** Saves Edit Account, from the edit button beside the name. Left out for a DRM. */
  onUpdateAccount?: (edit: AccountEdit) => Promise<void>
  /** Every account the person can see, for Edit Account's Referred By and duplicate check. */
  accounts?: readonly Account[]
  /** Who can look after the account, for Edit Account. */
  reps?: readonly string[]
  /** The person signed in. */
  me?: string
  /** Changes the site's lead status, from the window behind it in the top card. Left out for a DRM. */
  onLeadStatus?: (siteNumber: string, status: SiteStatus, notes: string) => Promise<void>
  /** The permit office for the site on screen, once its details have loaded. */
  ahj?: string
  /** Adds a site to the account and returns it. */
  onAddSite: (site: NewSite) => Promise<Site>
  /** Deletes a site, from the account menu's site switch. Left out for a DRM. */
  onDeleteSite?: (siteNumber: string) => Promise<void>
  /** Saves what the tabs' "Add" buttons add. */
  onAdd: AccountAdditions
  /** Changes and deletes files, notes, contacts and referrals from their side panels. */
  onRecord?: RecordActions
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
  onDeleteSite,
  onUpdateAccount,
  accounts = [],
  reps = [],
  me = '',
  onLeadStatus,
  ahj,
  onAdd,
  onRecord,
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
  // The Accounts list's Edit opens the page with Edit Account open (…?edit=account).
  const [requesting, setRequesting] = useState<AccountRequest | 'contact' | 'lead status' | null>(
    editing === 'account' && onUpdateAccount ? 'contact' : null,
  )
  const [adding, setAdding] = useState<AccountAddition | null>(null)
  const [barSlot, setBarSlot] = useState<HTMLElement | null>(null)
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
  // And its Delete Site asks this way, for the site on screen.
  const askedToDelete = handed?.request === deleteSiteRequest && onDeleteSite !== undefined
  // The site it was opened for: once deleted, the page moves on to another while the lists catch up.
  const [deleting, setDeleting] = useState<Site | null>(null)
  if (askedToDelete && !deleting && sites[0]) setDeleting(sites[0])
  // Asked once: the request comes off the address right away, so closing the window doesn't open it
  // again for the next site, and neither does going back or reloading.
  const here = location.pathname + location.search
  useEffect(() => {
    if (askedToDelete) void navigate(here, { replace: true, state: null })
  }, [askedToDelete, here, navigate])
  const stopDeleting = () => setDeleting(null)
  const top = useRef<HTMLDivElement>(null)
  const stickyHeader = useRef<HTMLDivElement>(null)
  // How much room the card takes while it stays put, for where scrolled-to parts stop.
  useEffect(() => {
    const header = stickyHeader.current
    const root = top.current
    if (!header || !root || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      const stays = getComputedStyle(header).position === 'sticky'
      if (stays) root.style.setProperty(headerSpaceVar, `${header.offsetHeight}px`)
      else root.style.removeProperty(headerSpaceVar)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(header)
    return () => observer.disconnect()
  }, [])
  const content = useRef<HTMLDivElement>(null)

  // Shown once: reloading the page shouldn't bring the message back.
  useEffect(() => {
    if (handedOver || askedToAdd) void navigate(location.pathname + location.search, { replace: true })
  }, [handedOver, askedToAdd, navigate, location.pathname, location.search])

  // The page starts at the part the address names: a table, a Details card (…#details-utility, or
  // …&edit=utility from before), or the top, breadcrumb and all. The Details cards load on their own and
  // push the tables down, so the page keeps its place, or that of a part picked from the menu, each time it
  // changes size, until the reader moves it. Switching sites doesn't move the page.
  const hash = location.hash.slice(1)
  const startCard = isDetailSection(editing)
    ? editing
    : editing && editing !== 'account'
      ? 'address'
      : undefined
  const startAt =
    record || tab === 'sites' || tab === 'activity'
      ? undefined
      : hash || (startCard ? detailSectionAnchor(startCard) : tab === 'details' ? '' : tableAnchor(tab))
  // As the page appears rather than just after, so it can't undo a pick made in between.
  useLayoutEffect(() => {
    if (startAt === undefined) {
      const start = content.current?.getBoundingClientRect().top ?? 0
      if (start < 0 || start > window.innerHeight / 2) content.current?.scrollIntoView?.({ block: 'start' })
      return
    }
    let part: string | undefined = startAt
    const go = () => {
      if (part) goToSection(part, { smooth: false, focus: false })
      else if (part === '') top.current?.closest('main')?.scrollTo?.({ top: 0 })
    }
    go()
    const stay = () => {
      part = undefined
    }
    // Picking a part from the menu puts the keyboard on it. Anything else in focus is being used.
    const focused = ({ target }: FocusEvent) => {
      const { id, tabIndex } = target as HTMLElement
      part = id && tabIndex === -1 ? id : undefined
    }
    const main = top.current?.closest('main')
    main?.addEventListener('focusin', focused)
    const moves = ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const
    for (const move of moves) document.addEventListener(move, stay, { passive: true })
    const resized = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(go)
    if (content.current) resized?.observe(content.current)
    return () => {
      resized?.disconnect()
      main?.removeEventListener('focusin', focused)
      for (const move of moves) document.removeEventListener(move, stay)
    }
  }, [startAt])

  // The list of sites fills the window, as the Accounts page does, so only its rows scroll. Not on a
  // phone, where the account's card would leave it no room: there the page scrolls.
  const listing = !record && tab === 'sites'
  return (
    <Box
      ref={top}
      {...(listing && fillPageAttribute)}
      sx={(theme) => ({
        scrollMarginTop: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: { xs: 2, lg: 3 },
        minWidth: 0,
        ...(listing && { [theme.breakpoints.up('sm')]: fillPageSx }),
      })}
    >
      {card ?? (
        <Box
          ref={stickyHeader}
          {...stickyHeaderAttribute}
          sx={(theme) => ({
            // On wider screens the card stays at the top, so its buttons and whose account it is are
            // always in view. The page's color above and below it (as deep as the gaps around it) hides
            // what scrolls under it. Phones and small tablets have too little room for it to stay.
            [theme.breakpoints.up('md')]: {
              position: 'sticky',
              // Up through the page's top padding, to the very top of the window.
              top: theme.spacing(-3),
              zIndex: theme.zIndex.appBar,
              bgcolor: 'st.page',
              // The breadcrumb's gap above it, and the page's gap under it.
              pt: 2,
              mt: -2,
              pb: 2,
              mb: -2,
            },
            [theme.breakpoints.up('lg')]: { pb: 3, mb: -3 },
          })}
        >
          <AccountHeader
            account={account}
            site={sites[0]}
            ahj={ahj}
            onEditAccount={onUpdateAccount && (() => setRequesting('contact'))}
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
        </Box>
      )}
      <ActionBarSlotProvider value={barSlot}>
        <Box
          ref={content}
          sx={{
            scrollMarginTop: belowHeader,
            display: 'flex',
            flexDirection: 'column',
            gap: { xs: 2, lg: 3 },
            minWidth: 0,
            flexGrow: 1,
            // The list takes what's left under the account's card, and scrolls inside it.
            ...(listing && { minHeight: 0 }),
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
                  titleOutside
                  id={detailSectionAnchor('address')}
                  title={detailSections[0].title}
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
                <Box
                  key={id}
                  id={tableAnchor(id)}
                  tabIndex={-1}
                  sx={{ scrollMarginTop: belowHeader, outline: 'none' }}
                >
                  <AccountTable
                    tab={id}
                    // Another site starts with its own search, filters and checked rows.
                    key={siteNumber}
                    detail={detail}
                    siteLabel={several ? siteAddress : undefined}
                    onAdd={setAdding}
                    canAddReferral={!forDrm}
                    records={onRecord}
                    sites={whole.sites}
                  />
                </Box>
              ))}
            </>
          )}
        </Box>
      </ActionBarSlotProvider>
      {/* The Details cards' Save bar, at the very end, so it stays at the bottom of the window down
          to the last table. */}
      <Box
        ref={setBarSlot}
        sx={(theme) => ({
          position: 'sticky',
          bottom: 'calc(-1 * var(--page-pad-bottom, 0px))',
          zIndex: theme.zIndex.appBar,
          // No room of its own: the page's gap before it and its padding after it.
          mt: { xs: -2, lg: -3 },
          mb: 'calc(-1 * var(--page-pad-bottom, 0px))',
          '&:empty': { mb: 0 },
        })}
      />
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
      {requesting === 'contact' && onUpdateAccount && (
        <EditAccountDialog
          account={account}
          accounts={accounts}
          reps={reps}
          me={me}
          onSubmit={async (edit) => {
            await onUpdateAccount(edit)
            setRequesting(null)
            setDone('Account saved.')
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
      {deleting && onDeleteSite && (
        <DeleteSiteDialog
          site={deleting}
          detail={whole}
          onConfirm={async () => {
            await onDeleteSite(deleting.siteNumber)
            // The account opens on another of its sites, if it has one.
            void navigate(accountPath(account.accountNumber, 'details'), {
              replace: true,
              state: { notice: `Site ${deleting.siteNumber} deleted.` },
            })
          }}
          onMarkLost={
            onLeadStatus &&
            (() => onLeadStatus(deleting.siteNumber, 'Lost', 'Marked Lost instead of deleted'))
          }
          onClose={stopDeleting}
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
      <NotePopups accountNumber={account.accountNumber} notes={detail.notes} />
      {adding && (
        <AccountAddDialog
          adding={adding}
          customer={account.name}
          takenEmails={takenEmails}
          // Files and notes go on the site on screen.
          save={{
            ...onAdd,
            file: (files) => onAdd.file({ ...files, siteNumber: sites[0]?.siteNumber ?? null }),
            note: (note) => onAdd.note({ ...note, siteNumber: sites[0]?.siteNumber ?? null }),
          }}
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
