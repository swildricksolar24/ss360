import { useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router'
import { useAccount, useAddFiles } from '../../api/accounts'
import { useAddProposal, useGeneratePlans, useProposalSetup } from '../../api/proposals'
import { useSendDesignRequest, useSendSurveyRequest } from '../../api/requests'
import type { AccountDetail, Site } from '../../api/types'
import { QueryState } from '../../components/data'
import { accountPath } from '../../lib/paths'
import { useRole } from '../auth/signedInUser'
import { onSite, siteToOpen } from '../accounts/accountSites'
import { InternalNotes } from './InternalNotes'
import { NewProposalView } from './NewProposalView'
import { ProposalFiles } from './ProposalFiles'
import { kindNamed } from './proposalKinds'

/** /accounts/:accountNumber/proposals/new?site=:siteNumber&type=:type. Picks a site the way the account page does. The type comes from the Add Proposal window; without one it's Solar. */
export function NewProposalPage() {
  const { accountNumber = '' } = useParams()
  const [params] = useSearchParams()
  return (
    <QueryState query={useAccount(accountNumber)} label="this account">
      {(account) => {
        const wanted = params.get('site') ?? siteToOpen(account)
        const site = account.sites.find((s) => s.siteNumber === wanted)
        return site ? (
          <SiteProposal key={site.siteNumber} account={account} site={site} />
        ) : (
          <Navigate to={accountPath(accountNumber, 'proposals')} replace />
        )
      }}
    </QueryState>
  )
}

function SiteProposal({ account: { account, sites, files }, site }: { account: AccountDetail; site: Site }) {
  const add = useAddProposal(account.accountNumber, site.siteNumber)
  const addFiles = useAddFiles(account.accountNumber)
  // Files are kept with the site right away, but there is no proposal to link them to until it's saved.
  const [links, setLinks] = useState<Record<string, boolean>>()
  const siteFiles = files.filter(onSite(site.siteNumber))
  const linked = siteFiles.filter((f) => links?.[f.id] ?? f.type === 'Utility')
  const generate = useGeneratePlans()
  const designRequest = useSendDesignRequest(account.accountNumber)
  const surveyRequest = useSendSurveyRequest(account.accountNumber)
  const role = useRole()
  const [params] = useSearchParams()
  return (
    <QueryState query={useProposalSetup(account.accountNumber, site.siteNumber)} label="the proposal form">
      {(setup) => (
        <NewProposalView
          account={account}
          site={site}
          setup={setup}
          startKind={kindNamed(params.get('type'))?.value}
          backTo={accountPath(
            account.accountNumber,
            'proposals',
            sites.length > 1 ? site.siteNumber : undefined,
          )}
          notes={<InternalNotes accountNumber={account.accountNumber} siteNumber={site.siteNumber} />}
          files={
            <ProposalFiles
              accountNumber={account.accountNumber}
              source={{
                files: linked,
                siteFiles,
                customer: account.name,
                onAdd: async (added) => {
                  const saved = await addFiles.mutateAsync({ siteNumber: site.siteNumber, files: added })
                  setLinks((now) => ({ ...now, ...Object.fromEntries(saved.map((f) => [f.id, true])) }))
                },
                onLink: async (ids) =>
                  setLinks(Object.fromEntries(siteFiles.map((f) => [f.id, ids.includes(f.id)]))),
              }}
            />
          }
          onSave={(proposal) => add.mutateAsync({ proposal, fileIds: links && linked.map((f) => f.id) })}
          onDesignRequest={role === 'Dealer' ? designRequest.mutateAsync : undefined}
          onSurveyRequest={surveyRequest.mutateAsync}
          onGenerate={generate.mutateAsync}
        />
      )}
    </QueryState>
  )
}
