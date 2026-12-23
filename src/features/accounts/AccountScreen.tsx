import { useEffect, useRef, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import {
  useAccount,
  useAccounts,
  useAddContact,
  useAddFiles,
  useAddNote,
  useAddReferral,
} from '../../api/accounts'
import { useSendDesignRequest, useSendSurveyRequest, useSurveyComplete } from '../../api/requests'
import {
  findAreaChoices,
  findUtilities,
  useAddSite,
  useProjectDetails,
  useSaveProjectDetails,
} from '../../api/sites'
import type { AccountDetail, Site } from '../../api/types'
import { QueryState } from '../../components/data'
import { accountPath, orderPath } from '../../lib/paths'
import { processesOrders } from '../auth/sampleAccounts'
import { useRole } from '../auth/signedInUser'
import { SiteChat } from '../chat/SiteChat'
import { ProjectDetailsForm } from '../sites/ProjectDetailsForm'
import { signeesOf } from '../sites/signees'
import { onlyOrder, recordSite, siteOnScreen } from './accountSites'
import type { AccountTab } from './accountTabs'
import { AccountView } from './AccountView'
import { ProjectDetailsCards } from './ProjectDetailsCards'
import { SiteCard } from './SiteCard'

export interface AccountScreenProps {
  accountNumber: string
  tab: AccountTab
  /** The site the address names, if any. */
  site?: string | null
  /** Opens the site's details for editing, in place. */
  editing?: boolean
  /** One of the account's proposals or orders, shown on its tab in place of the list. */
  record?: { proposalNumber: string; content: ReactNode; card?: ReactNode }
}

/** The account page with its data: any of its tabs, or one of its proposals or orders. */
export function AccountScreen({
  accountNumber,
  tab,
  site: named,
  editing = false,
  record,
}: AccountScreenProps) {
  const { state } = useLocation()
  const role = useRole()
  const query = useAccount(accountNumber)
  const designRequest = useSendDesignRequest(accountNumber)
  const surveyRequest = useSendSurveyRequest(accountNumber)
  const surveyComplete = useSurveyComplete(accountNumber)
  const addSite = useAddSite(accountNumber)
  const file = useAddFiles(accountNumber).mutateAsync
  const note = useAddNote(accountNumber).mutateAsync
  const contact = useAddContact(accountNumber).mutateAsync
  const referral = useAddReferral(accountNumber).mutateAsync
  const customers = useAccounts().data ?? []
  return (
    <QueryState query={query} label="this account">
      {(detail) => {
        const siteNumber = siteOnScreen(detail, record ? recordSite(detail, record.proposalNumber) : named)
        const only = tab === 'orders' && !record && onlyOrder(detail, siteNumber)
        // As on live: a list of one order would only be a step in between.
        if (only)
          return (
            <Navigate
              to={orderPath(only, processesOrders(role) ? 'overview' : 'commission')}
              replace
              state={state}
            />
          )
        return (
          <AccountView
            detail={detail}
            tab={tab}
            onDesignRequest={designRequest.mutateAsync}
            onSurveyRequest={surveyRequest.mutateAsync}
            forDrm={role === 'DRM'}
            onSurveyComplete={processesOrders(role) ? surveyComplete.mutateAsync : undefined}
            findUtilities={findUtilities}
            onAddSite={addSite.mutateAsync}
            onAdd={{ file, note, contact, referral }}
            takenEmails={[...customers, ...detail.referrals].map((person) => person.email)}
            siteNumber={siteNumber}
            record={record?.content}
            card={record?.card}
            chat={(shown) => <SiteChat key={shown.siteNumber} site={shown} />}
            projectDetails={(shown, siteLabel) => (
              <SiteProjectDetails
                key={shown.siteNumber}
                account={detail}
                site={shown}
                siteLabel={siteLabel}
                editing={editing && shown.siteNumber === named}
              />
            )}
          />
        )
      }}
    </QueryState>
  )
}

interface SiteProjectDetailsProps {
  account: AccountDetail
  site: Site
  siteLabel?: string
  editing: boolean
}

/** A site's cards on the Details tab, to read or to edit. */
function SiteProjectDetails({ account: whole, site, siteLabel, editing }: SiteProjectDetailsProps) {
  const { account, sites } = whole
  const query = useProjectDetails(account.accountNumber, site.siteNumber)
  const save = useSaveProjectDetails(account.accountNumber, site.siteNumber)
  const editButton = useRef<HTMLAnchorElement>(null)
  const wasEditing = useRef(editing)
  // Done editing: the keyboard, and the view, go back to where editing started.
  useEffect(() => {
    if (wasEditing.current && !editing) editButton.current?.focus()
    wasEditing.current = editing
  }, [editing])

  if (editing && query.data)
    return (
      <ProjectDetailsForm
        site={site}
        siteLabel={siteLabel}
        details={query.data}
        signees={signeesOf(whole)}
        backTo={accountPath(account.accountNumber, 'details', sites.length > 1 ? site.siteNumber : undefined)}
        findUtilities={findUtilities}
        findAreaChoices={findAreaChoices}
        onSave={save.mutateAsync}
      />
    )
  return (
    <>
      <SiteCard site={site} siteLabel={siteLabel} details={query.data} editRef={editButton} />
      <QueryState query={query} label="this site's details">
        {(details) => <ProjectDetailsCards details={details} signees={signeesOf(whole)} />}
      </QueryState>
    </>
  )
}
