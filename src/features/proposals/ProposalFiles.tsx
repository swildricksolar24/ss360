import Box from '@mui/material/Box'
import { useAccount, useChangeRecord } from '../../api/accounts'
import type { Proposal } from '../../api/types'
import { FilesTable } from '../accounts/AccountTables'
import { useRole } from '../auth/signedInUser'
import { ApartFromForm } from './ApartFromForm'
import { proposalAnchor } from './proposalMenu'
import { useProposalFiles, type ProposalFilesSource } from './useProposalFiles'

export interface ProposalFilesProps extends Pick<Proposal, 'accountNumber'> {
  source: ProposalFilesSource
}

/**
 * The files that are part of a proposal, and later of its order. All of them are the site's: adding one
 * here keeps it there too, and removing one only takes it off the proposal. Saved right away.
 */
export function ProposalFiles({ accountNumber, source }: ProposalFilesProps) {
  const { files, addOnly, onLink } = source
  const sites = useAccount(accountNumber).data?.sites ?? []
  const change = useChangeRecord(accountNumber).mutateAsync
  const forDrm = useRole() === 'DRM'
  const { buttons, windows } = useProposalFiles(source)
  return (
    <ApartFromForm>
      <FilesTable
        id={proposalAnchor('files')}
        files={files}
        sites={sites}
        toolbarEnd={<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{buttons}</Box>}
        onRename={
          onLink && !forDrm ? (id, name) => change({ tab: 'files', id, change: { name } }) : undefined
        }
        onUnlink={
          onLink && !addOnly ? (id) => onLink(files.filter((f) => f.id !== id).map((f) => f.id)) : undefined
        }
      />
      {windows}
    </ApartFromForm>
  )
}
