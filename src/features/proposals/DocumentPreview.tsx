import DrawOutlined from '@mui/icons-material/DrawOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { useCustomerProposal } from '../../api/proposals'
import type { CustomerProposal, DocumentStatus, ProposalDocument } from '../../api/types'
import { QueryState, StatusChip } from '../../components/data'
import { formatCurrency, formatNumber } from '../../lib/format'
import { PaperDialog } from './PaperDialog'
import { PaperFacts, PaperPage, paperPad, PaperSection } from './PaperPage'
import { documentNames, planTitle } from './savedProposal'

export interface DocumentPreviewProps {
  document: ProposalDocument
  proposalNumber: string
  /** The accepted plan's letter. */
  letter: string
  status: DocumentStatus
  /** The email it goes to. */
  signer: string
  /** Left out when it can't be sent. */
  onSend?: () => Promise<unknown>
  onClose: () => void
}

/** Live's document window: read it, print it, then send it to be signed. */
export function DocumentPreview({
  document,
  proposalNumber,
  letter,
  status,
  signer,
  onSend,
  onClose,
}: DocumentPreviewProps) {
  const query = useCustomerProposal(proposalNumber, letter)
  const [sending, setSending] = useState<'no' | 'busy' | 'failed'>('no')
  async function send() {
    setSending('busy')
    try {
      await onSend!()
      onClose()
    } catch {
      setSending('failed')
    }
  }
  return (
    <PaperDialog
      title={documentNames[document]}
      detail={`${status === 'Not Sent' ? 'Goes' : 'Went'} to ${signer}`}
      ready={query.isSuccess}
      onClose={onClose}
      tools={
        <StatusChip
          label={status === 'Sent' ? 'Out for Signature' : status}
          tone={status === 'Sent' ? 'info' : undefined}
        />
      }
      actions={
        onSend && (
          <Button
            size="small"
            variant="contained"
            startIcon={<DrawOutlined />}
            disabled={!query.isSuccess}
            loading={sending === 'busy'}
            onClick={() => void send()}
          >
            {status === 'Sent' ? 'Send Again' : 'Send for Signature'}
          </Button>
        )
      }
    >
      {sending === 'failed' && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Couldn't send the document. Check your connection and try again.
        </Alert>
      )}
      <QueryState query={query} label="this document">
        {(proposal) => <DocumentPaper document={document} proposal={proposal} />}
      </QueryState>
    </PaperDialog>
  )
}

/** Stands in for the real forms, whose legal text wasn't copied from the live portal. */
export function DocumentPaper({
  document,
  proposal,
}: {
  document: ProposalDocument
  proposal: CustomerProposal
}) {
  const { customer, dealer, plan, system, equipment } = proposal
  const agreement = document === 'agreement'
  return (
    <PaperPage label={documentNames[document]}>
      <Box sx={{ px: paperPad, py: 4 }}>
        <Typography variant="h1" component="h3">
          {documentNames[document]}
        </Typography>
        <Typography color="textSecondary">
          Sample. The real document's terms go here once the portal is connected.
        </Typography>
      </Box>
      <PaperSection title={agreement ? 'Parties' : 'Utility Account'}>
        <PaperFacts
          facts={[
            [agreement ? 'Customer' : 'Account Holder', customer.name],
            ['Property', customer.address],
            agreement ? ['Dealer', dealer.company] : ['Utility', customer.utility],
            ['Proposal #', proposal.proposalNumber],
          ]}
        />
      </PaperSection>
      <PaperSection title="System">
        <PaperFacts
          facts={[
            ['System Size', system.kw > 0 && `${system.kw.toFixed(2)} kW`],
            ...equipment.map((e): [string, string] => [e.name, formatNumber(e.qty)]),
          ]}
        />
      </PaperSection>
      {agreement && (
        <PaperSection title="Price and Payment">
          <PaperFacts
            facts={[
              ['Plan', planTitle(plan)],
              ['System Gross Cost', formatCurrency(plan.grossCost)],
              ['Down Payment', plan.initialInvestment > 0 && formatCurrency(plan.initialInvestment)],
              ['Monthly Payment', plan.monthlyPayment !== null && formatCurrency(plan.monthlyPayment)],
              ['Term (Months)', plan.termMonths !== null && formatNumber(plan.termMonths)],
            ]}
          />
        </PaperSection>
      )}
      <PaperSection title="Signatures">
        <Box
          sx={{
            display: 'grid',
            gap: 4,
            pt: 4,
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
            breakInside: 'avoid',
          }}
        >
          {[customer.name, ...(agreement ? [dealer.company] : [])].map((name) => (
            <Box key={name} sx={{ borderTop: 1, borderColor: 'text.secondary', pt: 0.5 }}>
              <Typography variant="body2" color="textSecondary">
                {name}, signature and date
              </Typography>
            </Box>
          ))}
        </Box>
      </PaperSection>
    </PaperPage>
  )
}
