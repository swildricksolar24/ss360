import LinkOutlined from '@mui/icons-material/LinkOutlined'
import SendOutlined from '@mui/icons-material/SendOutlined'
import Button from '@mui/material/Button'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import { useCustomerProposal } from '../../api/proposals'
import type { ProposalPlan } from '../../api/types'
import { QueryState } from '../../components/data'
import { size } from '../../theme'
import { PaperDialog } from './PaperDialog'
import { ProposalPaper } from './ProposalPaper'
import { customerLink, planTitle } from './savedProposal'

export interface ProposalPreviewProps {
  proposalNumber: string
  plans: ProposalPlan[]
  /** The plan on show. */
  letter: string
  onPick: (letter: string) => void
  /** Left out once the plans can't be shared any more. */
  onShare?: () => void
  /** Says something at the bottom of the page. */
  onSay: (message: string) => void
  onClose: () => void
}

/** Live's View Proposal window: a plan as the customer sees it, to print, share or copy the link to. */
export function ProposalPreview({
  proposalNumber,
  plans,
  letter,
  onPick,
  onShare,
  onSay,
  onClose,
}: ProposalPreviewProps) {
  const query = useCustomerProposal(proposalNumber, letter)
  const plan = plans.find((p) => p.letter === letter)
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(customerLink(proposalNumber, letter))
      onSay('Link copied.')
    } catch {
      onSay("Couldn't copy the link. Try again.")
    }
  }
  return (
    <PaperDialog
      title={`Plan ${letter} Proposal`}
      detail={plan && planTitle(plan)}
      pageKey={letter}
      ready={query.isSuccess}
      onClose={onClose}
      tools={
        plans.length > 1 && (
          <ToggleButtonGroup
            exclusive
            size="small"
            color="secondary"
            aria-label="Plan"
            value={letter}
            onChange={(_, next: string | null) => next && onPick(next)}
            sx={{ '& .MuiToggleButton-root': { height: size.controlSmall, minWidth: size.controlSmall } }}
          >
            {plans.map((p) => (
              <ToggleButton key={p.letter} value={p.letter} aria-label={`Plan ${p.letter}`}>
                {p.letter}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        )
      }
      actions={
        <>
          <Button
            size="small"
            variant="outlined"
            startIcon={<LinkOutlined />}
            onClick={() => void copyLink()}
          >
            Copy Link
          </Button>
          {onShare && (
            <Button size="small" variant="contained" startIcon={<SendOutlined />} onClick={onShare}>
              Share
            </Button>
          )}
        </>
      }
    >
      <QueryState query={query} label="this proposal">
        {(proposal) => <ProposalPaper proposal={proposal} />}
      </QueryState>
    </PaperDialog>
  )
}
