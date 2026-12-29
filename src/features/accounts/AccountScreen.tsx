import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import {
  useAccount,
  useAccounts,
  useAddContact,
  useAddFiles,
  useAddNote,
  useAddReferral,
  useChangeRecord,
  useDeleteRecord,
  useUpdateAccount,
} from '../../api/accounts'
import { useSendDesignRequest, useSendSurveyRequest, useSurveyComplete } from '../../api/requests'
import {
  findAreaChoices,
  findUtilities,
  useAddSite,
  useDeleteSite,
  useProjectDetails,
  useSaveProjectDetails,
  useSiteActions,
} from '../../api/sites'
import type { AccountDetail, Site } from '../../api/types'
import { QueryState } from '../../components/data'
import { accountPath } from '../../lib/paths'
import { processesOrders } from '../auth/sampleAccounts'
import { useRole, useSignedInUser } from '../auth/signedInUser'
import { useUsers } from '../../api/users'
import { ProjectDetailsForm } from '../sites/ProjectDetailsForm'
import { signeesOf } from '../sites/signees'
import { recordSite, siteOnScreen } from './accountSites'
import type { AccountTab } from './accountTabs'
import { AccountView } from './AccountView'

export interface AccountScreenProps {
  accountNumber: string
  tab: AccountTab
  /** The site the address names, if any. */
  site?: string | null
  /** A Details card to start at, from older links: "true" for the first, or one card's id. */
  editing?: string | null
  /**
   * Shown in place of the single page: one of the account's proposals or orders (with its number), or
   * a page of its own such as the full Activity Log.
   */
  record?: { proposalNumber?: string; content: ReactNode; card?: ReactNode }
}

/** The account page with its data: any of its tabs, or one of its proposals or orders. */
export function AccountScreen({
  accountNumber,
  tab,
  site: named,
  editing = null,
  record,
}: AccountScreenProps) {
  const { state } = useLocation()
  const role = useRole()
  const query = useAccount(accountNumber)
  const designRequest = useSendDesignRequest(accountNumber)
  const surveyRequest = useSendSurveyRequest(accountNumber)
  const surveyComplete = useSurveyComplete(accountNumber)
  const addSite = useAddSite(accountNumber)
  const deleteSite = useDeleteSite(accountNumber)
  const file = useAddFiles(accountNumber).mutateAsync
  const note = useAddNote(accountNumber).mutateAsync
  const contact = useAddContact(accountNumber).mutateAsync
  const referral = useAddReferral(accountNumber).mutateAsync
  const updateAccount = useUpdateAccount(accountNumber)
  const changeRecord = useChangeRecord(accountNumber).mutateAsync
  const deleteRecord = useDeleteRecord(accountNumber).mutateAsync
  const users = useUsers().data ?? []
  const me = useSignedInUser().name ?? 'Me'
  const siteActions = useSiteActions()
  const customers = useAccounts().data ?? []
  // The site on screen's details give the top card its AHJ; the Details tab asks for the same ones.
  const shownSite = query.data
    ? siteOnScreen(query.data, record?.proposalNumber ? recordSite(query.data, record.proposalNumber) : named)
    : ''
  const ahj = useProjectDetails(accountNumber, shownSite).data?.ahj
  return (
    <QueryState query={query} label="this account">
      {(detail) => {
        const siteNumber = siteOnScreen(
          detail,
          record?.proposalNumber ? recordSite(detail, record.proposalNumber) : named,
        )
        // List is for accounts with more than one site.
        if (tab === 'sites' && detail.sites.length < 2)
          return <Navigate to={accountPath(accountNumber, 'details')} replace state={state} />
        return (
          <AccountView
            detail={detail}
            tab={tab}
            editing={editing}
            onDesignRequest={designRequest.mutateAsync}
            onSurveyRequest={surveyRequest.mutateAsync}
            forDrm={role === 'DRM'}
            onSurveyComplete={processesOrders(role) ? surveyComplete.mutateAsync : undefined}
            findUtilities={findUtilities}
            onAddSite={addSite.mutateAsync}
            onDeleteSite={role === 'DRM' ? undefined : deleteSite.mutateAsync}
            onUpdateAccount={role === 'DRM' ? undefined : updateAccount.mutateAsync}
            accounts={customers}
            reps={users.map((u) => u.name)}
            me={me}
            onLeadStatus={
              role === 'DRM'
                ? undefined
                : (site, status, notes) => siteActions.setStatus({ siteNumbers: [site], status, notes })
            }
            ahj={ahj}
            onAdd={{ file, note, contact, referral }}
            onRecord={
              role === 'DRM'
                ? undefined
                : {
                    change: (tab, id, change) => changeRecord({ tab, id, change }),
                    remove: (tab, id) => deleteRecord({ tab, id }),
                  }
            }
            takenEmails={[...customers, ...detail.referrals].map((person) => person.email)}
            siteNumber={siteNumber}
            record={record?.content}
            card={record?.card}
            projectDetails={(shown) => (
              <SiteProjectDetails key={shown.siteNumber} account={detail} site={shown} />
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
}

/** A site's Details cards, always open to edit, once what is on file for it has loaded. */
function SiteProjectDetails({ account: whole, site }: SiteProjectDetailsProps) {
  const { account } = whole
  const query = useProjectDetails(account.accountNumber, site.siteNumber)
  const save = useSaveProjectDetails(account.accountNumber, site.siteNumber)
  const addContact = useAddContact(account.accountNumber).mutateAsync
  return (
    <QueryState query={query} label="this site's details">
      {(details) => (
        <ProjectDetailsForm
          details={details}
          signees={signeesOf(whole)}
          findUtilities={findUtilities}
          findAreaChoices={findAreaChoices}
          onSave={save.mutateAsync}
          onAddContact={({ name, email, title }) =>
            addContact({
              name,
              email,
              title,
              cc: [],
              bcc: [],
              phones: [],
              company: null,
              role: null,
              notes: '',
            })
          }
        />
      )}
    </QueryState>
  )
}
