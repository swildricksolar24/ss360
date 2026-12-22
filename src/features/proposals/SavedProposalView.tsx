import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import type { ProposalActions } from '../../api/proposals'
import type {
  Account,
  NewDesignRequest,
  NewSurveyRequest,
  ProposalDocument,
  SavedProposal,
  Site,
} from '../../api/types'
import {
  ActionsMenu,
  ConfirmDialog,
  ListRow,
  PageHeader,
  RowList,
  StatusChip,
  useNotYetBuilt,
} from '../../components/data'
import { FormSection } from '../../components/form'
import { formatDate, formatNumber } from '../../lib/format'
import { proposalPath } from '../../lib/paths'
import { DesignRequestDialog } from '../requests/DesignRequestDialog'
import { SurveyRequestDialog } from '../requests/SurveyRequestDialog'
import { OrderChecklist } from './OrderChecklist'
import { isComplete } from './checklistQuestions'
import { PlansSection } from './PlansSection'
import { ProposalDetails } from './ProposalDetails'
import { ProposalSummary } from './ProposalSummary'
import {
  canGeneratePlans,
  canSubmitOrder,
  documentNames,
  isOpen,
  orderWithDealer,
  proposalStep,
  type ProposalStep,
} from './savedProposal'
import { UploadDocumentsDialog } from './UploadDocumentsDialog'

const stepTone = { need: 'warning', wait: 'info', done: 'neutral' } as const
const documents: ProposalDocument[] = ['agreement', 'utilityPacket']
/** Where the next step's button scrolls to. */
const places = {
  plans: ['proposal-plans', 'See the plans'],
  documents: ['proposal-documents', 'See the documents'],
  checklist: ['proposal-checklist', 'Go to the checklist'],
} as const

type Asking =
  | { what: 'submit' | 'cancel' | 'upload' | 'design' | 'survey' }
  | { what: 'share' | 'accept'; plan: string }
  | { what: 'document'; document: ProposalDocument }

export interface SavedProposalViewProps {
  saved: SavedProposal
  account: Account
  site: Site
  actions: ProposalActions
  onDesignRequest: (request: NewDesignRequest) => Promise<void>
  onSurveyRequest: (request: NewSurveyRequest) => Promise<void>
}

/**
 * A saved proposal, from its first draft to its order. Shows what to do next, the plans, and once one is
 * accepted, its documents and order checklist. What was filled in is edited on the proposal form.
 */
export function SavedProposalView({
  saved,
  account,
  site,
  actions,
  onDesignRequest,
  onSurveyRequest,
}: SavedProposalViewProps) {
  const { proposal, plans, checklist } = saved
  const number = proposal.proposalNumber
  const open = isOpen(proposal)
  const accepted = proposal.status === 'Accepted'
  const step = proposalStep(saved)
  const ready = canSubmitOrder(saved)

  const navigate = useNavigate()
  const location = useLocation()
  // What the page that led here did, e.g. "Proposal … saved."
  const handedOver = (location.state as { notice?: string } | null)?.notice
  const [done, setDone] = useState<string | null>(handedOver ?? null)
  const [asking, setAsking] = useState<Asking | null>(null)
  const [generating, setGenerating] = useState(false)
  const { show, notice } = useNotYetBuilt()
  const root = useRef<HTMLDivElement>(null)

  // Once shown, forget it, so a refresh doesn't show it again.
  useEffect(() => {
    if (handedOver) void navigate(location.pathname, { replace: true })
  }, [handedOver, navigate, location.pathname])
  // The page area keeps its scroll position between pages, so a new page starts from the top.
  useEffect(() => {
    root.current?.closest('main')?.scrollTo?.(0, 0)
  }, [])

  const close = () => setAsking(null)
  const finish = async (action: Promise<unknown>, message: string) => {
    await action
    setDone(message)
  }

  async function generate() {
    setGenerating(true)
    try {
      await finish(actions.generatePlans(), 'Plans generated.')
    } catch {
      setDone("Couldn't generate the plans. Check your connection and try again.")
    }
    setGenerating(false)
  }

  const stepButton = (action: NonNullable<ProposalStep['action']>) => {
    if (action === 'edit')
      return (
        <Button variant="contained" component={RouterLink} to={`${proposalPath(proposal)}/edit`}>
          Edit Proposal
        </Button>
      )
    if (action === 'generate')
      return (
        <Button
          variant="contained"
          disabled={!canGeneratePlans(saved)}
          loading={generating}
          onClick={() => void generate()}
        >
          Generate Plans
        </Button>
      )
    if (action === 'submit')
      return (
        <Button variant="contained" onClick={() => setAsking({ what: 'submit' })}>
          Submit Order
        </Button>
      )
    const [id, label] = places[action]
    return (
      <Button
        variant={step.tone === 'need' ? 'contained' : 'outlined'}
        onClick={() => {
          const section = document.getElementById(id)
          section?.scrollIntoView?.({ block: 'start' })
          section?.focus({ preventScroll: true })
        }}
      >
        {label}
      </Button>
    )
  }

  const figures: [string, string][] = [
    ['Usage', `${formatNumber(site.usageKwh)} kWh`],
    ['Panels', formatNumber(proposal.panelQty ?? 0)],
    ['System size', `${formatNumber(proposal.kwDc ?? 0)} kW`],
    ['Production', `${formatNumber(saved.productionKwh)} kWh`],
    ['Offset', site.usageKwh ? `${Math.round((saved.productionKwh / site.usageKwh) * 100)}%` : '--'],
  ]
  const comingSoon = (label: string) => ({ label, onSelect: () => show(label) })
  // Below the figures, which stay in view on wide screens.
  const place = { tabIndex: -1, sx: { scrollMarginTop: { xs: 16, md: 96 }, outline: 'none' } }

  const plansSection = plans.length > 0 && (
    <Box id="proposal-plans" {...place}>
      <PlansSection
        plans={plans}
        actionsFor={(plan) =>
          proposal.status === 'Canceled'
            ? []
            : [
                comingSoon('Preview Proposal'),
                ...(open
                  ? [
                      {
                        label: 'Share Proposal',
                        onSelect: () => setAsking({ what: 'share', plan: plan.letter }),
                      },
                    ]
                  : []),
                comingSoon('Print Proposal'),
                ...(open
                  ? [
                      {
                        label: 'Accept Proposal',
                        onSelect: () => setAsking({ what: 'accept', plan: plan.letter }),
                      },
                    ]
                  : []),
                comingSoon('Go to Financing Company Website'),
              ]
        }
      />
    </Box>
  )

  return (
    <Box
      ref={root}
      sx={{ maxWidth: 'lg', mx: 'auto', display: 'flex', flexDirection: 'column', gap: { xs: 2, sm: 3 } }}
    >
      <PageHeader
        title={proposal.proposalName}
        subtitle={
          <Box component="span" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            <StatusChip label={proposal.status} />
            <span>
              {number} · {account.name} · {site.address}
            </span>
          </Box>
        }
        actions={
          <>
            {open && (
              <>
                <Button variant="outlined" component={RouterLink} to={`${proposalPath(proposal)}/edit`}>
                  Edit
                </Button>
                <Button variant="outlined" onClick={() => setAsking({ what: 'design' })}>
                  Design Request
                </Button>
              </>
            )}
            <ActionsMenu
              label="More"
              fullLabel="More actions"
              actions={[
                { label: 'Request Site Survey', onSelect: () => setAsking({ what: 'survey' }) },
                comingSoon('Copy Proposal'),
                ...(proposal.status === 'Canceled'
                  ? []
                  : [{ label: 'Cancel Proposal', onSelect: () => setAsking({ what: 'cancel' }) }]),
                comingSoon('View History'),
                comingSoon('View Design Guidelines'),
                comingSoon('View Financing Matrix'),
              ]}
            />
          </>
        }
      />

      <ProposalSummary figures={figures} />

      <Card
        component="section"
        aria-label="Next step"
        sx={{
          p: { xs: 2, sm: 3 },
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box sx={{ flex: '1 1 280px', display: 'grid', justifyItems: 'start', gap: 0.5 }}>
          <StatusChip label={step.kind} tone={stepTone[step.tone]} />
          <Typography variant="h2" sx={{ mt: 0.5 }}>
            {step.title}
          </Typography>
          <Typography color="textSecondary">{step.text}</Typography>
        </Box>
        {step.action && stepButton(step.action)}
      </Card>

      {!accepted && plansSection}

      {accepted && (
        <>
          <Box id="proposal-documents" {...place}>
            <FormSection title="Documents and order">
              <RowList label="Documents and order">
                {documents.map((document) => {
                  const status = proposal[document]
                  return (
                    <ListRow
                      key={document}
                      title={documentNames[document]}
                      detail={`${status === 'Not Sent' ? 'Goes' : 'Went'} to ${saved.signers[document]}`}
                      end={
                        <>
                          <StatusChip
                            label={status === 'Sent' ? 'Out for Signature' : status}
                            tone={status === 'Sent' ? 'info' : undefined}
                          />
                          <Button
                            size="small"
                            variant="outlined"
                            aria-label={`Preview ${documentNames[document]}`}
                            onClick={() => show(`Preview ${documentNames[document]}`)}
                          >
                            Preview
                          </Button>
                          {status !== 'Signed' && (
                            <Button
                              size="small"
                              variant={status === 'Not Sent' ? 'contained' : 'outlined'}
                              aria-label={`${status === 'Sent' ? 'Send again' : 'Send'}: ${documentNames[document]}`}
                              onClick={() => setAsking({ what: 'document', document })}
                            >
                              {status === 'Sent' ? 'Send again' : 'Send'}
                            </Button>
                          )}
                        </>
                      }
                    />
                  )
                })}
                <ListRow
                  title="Order Checklist"
                  end={
                    isComplete(checklist.answers, plans[0]) ? (
                      <StatusChip label="Complete" />
                    ) : (
                      <StatusChip label="Not Complete" tone="warning" />
                    )
                  }
                />
                <ListRow
                  title="Order Submission"
                  detail={
                    saved.submittedOn
                      ? `Submitted ${formatDate(saved.submittedOn)}`
                      : ready
                        ? undefined
                        : 'Finish and save the order checklist first'
                  }
                  end={
                    <>
                      {orderWithDealer(proposal) ? (
                        <StatusChip
                          label={
                            proposal.orderStatus === 'Requires Attention'
                              ? 'Requires Attention'
                              : ready
                                ? 'Ready'
                                : 'Not Ready'
                          }
                          tone={
                            proposal.orderStatus === 'Requires Attention'
                              ? undefined
                              : ready
                                ? 'success'
                                : 'neutral'
                          }
                        />
                      ) : (
                        <StatusChip label={proposal.orderStatus ?? '--'} />
                      )}
                      {orderWithDealer(proposal) && (
                        <Button
                          size="small"
                          variant="contained"
                          disabled={!ready}
                          onClick={() => setAsking({ what: 'submit' })}
                        >
                          Submit Order
                        </Button>
                      )}
                    </>
                  }
                />
              </RowList>
              <RowList label="Order Documents" showLabel>
                {saved.files.map((f, i) => (
                  <ListRow
                    key={`${f.name}-${i}`}
                    dense
                    title={f.name}
                    detail={`Added ${formatDate(f.addedOn)}`}
                  />
                ))}
                <ListRow
                  dense
                  detail={saved.files.length ? 'Add more files.' : 'No documents yet.'}
                  end={
                    <Button size="small" variant="outlined" onClick={() => setAsking({ what: 'upload' })}>
                      Upload Documents
                    </Button>
                  }
                />
              </RowList>
            </FormSection>
          </Box>
          <Box id="proposal-checklist" {...place}>
            <OrderChecklist
              plan={plans[0]}
              saved={checklist}
              locked={!orderWithDealer(proposal)}
              onSave={(answers) => finish(actions.saveChecklist(answers), 'Checklist saved.')}
            />
          </Box>
        </>
      )}

      {/* Once accepted, the documents and the order come first. */}
      {accepted && plansSection}
      <ProposalDetails content={saved.content} equipment={saved.equipment} />

      {asking?.what === 'share' && (
        <ConfirmDialog
          title={`Share Plan ${asking.plan}?`}
          confirmLabel="Share"
          failedMessage="Couldn't share the plan. Check your connection and try again."
          onConfirm={() => finish(actions.sendPlan(asking.plan), `Plan ${asking.plan} shared.`)}
          onClose={close}
        >
          <Typography>
            {account.name} gets the proposal at {account.email}.
          </Typography>
        </ConfirmDialog>
      )}
      {asking?.what === 'accept' && (
        <ConfirmDialog
          title={`Accept Plan ${asking.plan}?`}
          confirmLabel="Accept"
          failedMessage="Couldn't accept the plan. Check your connection and try again."
          onConfirm={() => finish(actions.acceptPlan(asking.plan), `Plan ${asking.plan} accepted.`)}
          onClose={close}
        >
          <Typography>
            This accepts the plan for {account.name} and starts the order. The proposal can't be edited after
            that.
          </Typography>
        </ConfirmDialog>
      )}
      {asking?.what === 'document' && (
        <ConfirmDialog
          title={`Send the ${documentNames[asking.document]}?`}
          confirmLabel="Send"
          failedMessage="Couldn't send the document. Check your connection and try again."
          onConfirm={() =>
            finish(actions.sendDocument(asking.document), `${documentNames[asking.document]} sent.`)
          }
          onClose={close}
        >
          <Typography>It goes to {saved.signers[asking.document]} to sign.</Typography>
        </ConfirmDialog>
      )}
      {asking?.what === 'submit' && (
        <ConfirmDialog
          title="Submit this order?"
          confirmLabel="Submit Order"
          failedMessage="Couldn't submit the order. Check your connection and try again."
          onConfirm={() => finish(actions.submitOrder(), 'Order submitted.')}
          onClose={close}
        >
          <Typography>
            The office reviews order {number} next. The checklist can't be changed while they do.
          </Typography>
          {documents.some((d) => proposal[d] !== 'Signed') && (
            <Typography>
              Not signed yet:{' '}
              {documents
                .filter((d) => proposal[d] !== 'Signed')
                .map((d) => documentNames[d])
                .join(' and ')}
              .
            </Typography>
          )}
        </ConfirmDialog>
      )}
      {asking?.what === 'cancel' && (
        <ConfirmDialog
          title="Cancel this proposal?"
          confirmLabel="Cancel Proposal"
          closeLabel="Keep it"
          failedMessage="Couldn't cancel the proposal. Check your connection and try again."
          onConfirm={() => finish(actions.cancel(), `Proposal ${number} canceled.`)}
          onClose={close}
        >
          <Typography>
            Proposal {number} stays on the account but can't be used again.
            {accepted && ' Its order is canceled too.'}
          </Typography>
        </ConfirmDialog>
      )}
      {asking?.what === 'upload' && (
        <UploadDocumentsDialog
          onUpload={async (names) => {
            await finish(actions.uploadFiles(names), 'Documents uploaded.')
            close()
          }}
          onClose={close}
        />
      )}
      {asking?.what === 'design' && (
        <DesignRequestDialog
          customer={account.name}
          site={site}
          onSubmit={async (request) => {
            await finish(onDesignRequest(request), 'Design request sent.')
            close()
          }}
          onClose={close}
        />
      )}
      {asking?.what === 'survey' && (
        <SurveyRequestDialog
          customer={account.name}
          site={site}
          onSubmit={async (request) => {
            await finish(onSurveyRequest(request), 'Site survey request sent.')
            close()
          }}
          onClose={close}
        />
      )}
      <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
      {notice}
    </Box>
  )
}
