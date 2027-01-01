import type { SavedProposal } from '../api/types'
import { onSite } from '../features/accounts/accountSites'
import { accountDetail } from '../mocks/data/dealer'
import { every } from '../mocks/data/everyDealer'
import type { ProposalRecord } from '../mocks/data/proposalStore'

/** A sample record as the API answers with it: who signs, and the site's files. */
export function savedSample({ fileLinks = {}, ...record }: ProposalRecord): SavedProposal {
  const { accountNumber, siteNumber } = record.proposal
  const { orders } = every
  const { account, files } = accountDetail(accountNumber) ?? accountDetail(accountNumber, every)!
  const siteFiles = files.filter(onSite(siteNumber))
  return {
    ...record,
    files: siteFiles.filter((f) => fileLinks[f.id] ?? f.type === 'Utility'),
    siteFiles,
    acceptedForSite: [],
    fixes: orders.find((o) => o.proposalNumber === record.proposal.proposalNumber)?.fixes ?? [],
    signers: { agreement: account.email, utilityPacket: account.email },
  }
}
