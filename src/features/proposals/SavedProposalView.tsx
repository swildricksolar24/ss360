import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import FormControlLabel from '@mui/material/FormControlLabel'
import Link from '@mui/material/Link'
import Snackbar from '@mui/material/Snackbar'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'
import { useEffect, useId, useRef, useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import type { ProposalActions } from '../../api/proposals'
import type {
  Account,
  NewProposal,
  PlanChoice,
  ProposalDocument,
  SavedProposal,
  Site,
  SystemChoices,
} from '../../api/types'
import {
  ActionsMenu,
  ConfirmDialog,
  ListRow,
  RowList,
  StatusChip,
  useNotYetBuilt,
} from '../../components/data'
import { formatDate } from '../../lib/format'
import { accountPath, orderPath, proposalPath } from '../../lib/paths'
import { layout } from '../../theme'
import { useAccountRequests } from '../accounts/accountRequests'
import { RecordFooter } from '../accounts/RecordFooter'
import { RecordHeading } from '../accounts/RecordHeading'
import { OrderHeading } from '../orders/OrderHeading'
import { OrderChecklist, type ChecklistState } from './OrderChecklist'
import { isComplete } from './checklistQuestions'
import { PlanDialog } from './PlanDialog'
import { PlansSection } from './PlansSection'
import { ProposalDetails, type ProposalEditing } from './ProposalDetails'
import type { ProposalSetup } from './proposalFigures'
import { ProposalNoteDialog } from './ProposalNoteDialog'
import { ProposalOverview } from './ProposalOverview'
import { ProposalPartDialog, type EditPart } from './ProposalPartDialog'
import { ProposalWorkspace, type WorkspaceTab } from './ProposalWorkspace'
import { useNewLayout } from './useNewLayout'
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
import { ProposalSection } from './ProposalSection'
import { BackfeedDialog } from './BackfeedDialog'
import { BuildPanel } from './BuildPanel'
import { OrderLater, PlansLater } from './LaterSections'
import { SystemLossDialog } from './SystemLossDialog'
import { buildFromSaved } from './proposalBuild'
import { ProposalHeader } from './ProposalHeader'
import { proposalAnchor, useShowInProposalMenu, type ProposalMenuState } from './proposalMenu'
import { itemLists } from './newProposal'
import { belowHeader } from '../accounts/stickyHeader'
import { goToSection } from '../accounts/useSectionOnScreen'

const stepTone = { need: 'warning', wait: 'info', done: 'neutral' } as const
const documents: ProposalDocument[] = ['agreement', 'utilityPacket']
/** Where the next step's button scrolls to. */
const places = {
  plans: ['proposal-plans', 'See the plans'],
  documents: ['proposal-documents', 'See the documents'],
  checklist: ['proposal-checklist', 'Go to the Checklist'],
} as const

type Asking =
  | { what: 'submit' | 'cancel' | 'upload' | 'note' | 'generate' | 'design' }
  | { what: 'share' | 'accept' | 'remove'; plan: string }
  | { what: 'part'; part: EditPart; addedOnly?: boolean; setup: ProposalSetup }
  | { what: 'plan'; letter: string; setup: ProposalSetup }
  | { what: 'document'; document: ProposalDocument }
  | { what: 'loss'; array: number }
  | { what: 'backfeed' }

export interface SavedProposalViewProps {
  saved: SavedProposal
  account: Account
  site: Site
  actions: ProposalActions
  /** The account rep's phone, for the footer. */
  repPhone?: string
  /** The equipment and plans on offer, for the cards' options. Left out where nothing can be edited. */
  loadSetup?: () => Promise<ProposalSetup>
  /** Each company's plans, to pick from in the plans' columns. Left out until they are loaded. */
  planChoices?: SystemChoices['plans']
  /** Shows only the order still to submit: the next step, documents and checklist. */
  asOrder?: boolean
  /** On an order's page in the office: everything is there to see, and only documents can be added. */
  readOnly?: boolean
  /** For the office and the DRM, who complete designs. The menu under More is also different for each. */
  office?: { onHistory: () => void; isDrm: boolean }
}

/**
 * A saved proposal, from its first draft to its order. Its own page has a card at the top, a menu of its
 * parts on the left (useProposalMenu) and the build on the right (BuildPanel). Says what to do next, then has the live portal's cards in its order: the
 * system and its price, the plans, and once one is accepted, its documents and order checklist. Each
 * card's options change that part here. Edit opens all of it on the proposal form.
 */
export function SavedProposalView({
  saved,
  account,
  site,
  actions,
  repPhone,
  loadSetup,
  planChoices,
  asOrder = false,
  readOnly = false,
  office,
}: SavedProposalViewProps) {
  const { proposal, plans, checklist } = saved
  const number = proposal.proposalNumber
  const open = !readOnly && isOpen(proposal)
  const withDealer = !readOnly && orderWithDealer(proposal)
  const accepted = proposal.status === 'Accepted'
  const step = proposalStep(saved)
  const ready = canSubmitOrder(saved)

  const [done, setDone] = useState<string | null>(null)
  const [asking, setAsking] = useState<Asking | null>(null)
  const [generating, setGenerating] = useState(false)
  const [pickingPlan, setPickingPlan] = useState(false)
  const [saving, setSaving] = useState(false)
  const [checklistState, setChecklistState] = useState<ChecklistState>({ dirty: false, saving: false })
  const checklistId = useId()
  const openRequest = useAccountRequests()
  const navigate = useNavigate()
  const { show, notice } = useNotYetBuilt()
  const [hideCosts, setHideCosts] = useState(false)
  const [newLayout, setNewLayout] = useNewLayout()
  // The order page and the office's read-only view keep the classic layout.
  const workspace = newLayout && !asOrder && !readOnly
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>(accepted ? 'order' : 'proposal')
  // Hidden to start with, in case the customer is looking on.
  const [commissionShown, setCommissionShown] = useState(false)

  // On the proposal's own page it has its own card, menu and build panel. Inside an order it's one part.
  const ownPage = !asOrder && !readOnly
  const root = useRef<HTMLDivElement>(null)
  const { hash } = useLocation()
  const [startAt] = useState(hash.slice(1))
  // Opens at the top, or at the part the address names (the plans, just after generating them).
  useEffect(() => {
    if (!ownPage) return
    if (startAt) goToSection(startAt, { smooth: false, focus: false })
    else root.current?.closest('main')?.scrollTo?.(0, 0)
  }, [ownPage, startAt])
  const menu: ProposalMenuState = workspace
    ? {
        entries: [
          { id: 'overview', label: 'Proposal' },
          { id: 'plans', count: plans.length },
          ...(accepted ? [{ id: 'documents' as const, label: 'Order' }] : []),
        ],
        current: ({ proposal: 'overview', plans: 'plans', order: 'documents' } as const)[workspaceTab],
        onPick: (id) => setWorkspaceTab(id === 'plans' ? 'plans' : id === 'documents' ? 'order' : 'proposal'),
      }
    : {
        entries: [
          { id: 'overview' },
          { id: 'system', fill: saved.breakdown.arrays.length ? 'full' : 'empty' },
          ...itemLists.map((id) => ({ id, count: saved.breakdown[id].length })),
          { id: 'price' },
          { id: 'warranty' },
          { id: 'display' },
          { id: 'notes' },
          { id: 'plans', count: plans.length },
          { id: 'documents' },
          { id: 'checklist' },
        ],
      }
  useShowInProposalMenu(ownPage ? menu : null)

  const close = () => setAsking(null)
  const finish = async (action: Promise<unknown>, message: string) => {
    await action
    setDone(message)
  }

  async function generate() {
    setGenerating(true)
    try {
      await finish(actions.generatePlans(), 'Plans generated.')
      if (ownPage && !workspace) setTimeout(() => goToSection(proposalAnchor('plans')))
    } catch {
      setDone("Couldn't generate the plans. Check your connection and try again.")
    }
    setGenerating(false)
  }

  /** Opens a window that needs to know what is on offer. */
  async function withSetup(ask: (setup: ProposalSetup) => Asking) {
    try {
      setAsking(ask(await loadSetup!()))
    } catch {
      setDone("Couldn't load the options. Check your connection and try again.")
    }
  }
  async function saveContent(content: NewProposal) {
    const now = await actions.saveContent(content)
    setDone(plans.length && !now.plans.length ? 'Saved. Generate the plans again for new prices.' : 'Saved.')
  }
  const editing: ProposalEditing | undefined =
    open && loadSetup
      ? {
          onEdit: (part, addedOnly) => void withSetup((setup) => ({ what: 'part', part, addedOnly, setup })),
          onAddNote: () => setAsking({ what: 'note' }),
          onLoss: (array) => setAsking({ what: 'loss', array }),
          onBackfeed: () => setAsking({ what: 'backfeed' }),
          onShowParts: async (show) => {
            try {
              await saveContent({ ...saved.content, show, note: '' })
            } catch (error) {
              setDone("Couldn't save the change. Check your connection and try again.")
              throw error
            }
          },
        }
      : undefined
  /** Live's Save. Every change here is already saved, so this only dates the proposal again. */
  async function saveAll() {
    setSaving(true)
    try {
      await finish(actions.saveContent({ ...saved.content, note: '' }), 'Proposal saved.')
    } catch {
      setDone("Couldn't save the proposal. Check your connection and try again.")
    }
    setSaving(false)
  }
  /** From a plan's own column: saves right away, and its figures follow. */
  async function pickPlan(letter: string, choice: PlanChoice) {
    setPickingPlan(true)
    try {
      await finish(actions.changePlan(letter, choice), `Plan ${letter} updated.`)
    } catch {
      setDone("Couldn't change the plan. Check your connection and try again.")
    }
    setPickingPlan(false)
  }
  const addPlan = (letter: string) => void withSetup((setup) => ({ what: 'plan', letter, setup }))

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
          if (workspace) {
            // The section is on another tab: open it, then move to the section once it's drawn.
            setWorkspaceTab(action === 'plans' ? 'plans' : 'order')
            setTimeout(() => document.getElementById(id)?.focus({ preventScroll: true }))
            return
          }
          const section = document.getElementById(id)
          section?.scrollIntoView?.({ block: 'start' })
          section?.focus({ preventScroll: true })
        }}
      >
        {label}
      </Button>
    )
  }

  const completeDesign = () =>
    proposal.designStatus === 'Completed'
      ? setDone('Design Complete has already been performed for this proposal.')
      : setAsking({ what: 'design' })

  const comingSoon = (label: string) => ({ label, onSelect: () => show(label) })
  const place = { tabIndex: -1, sx: { scrollMarginTop: belowHeader, outline: 'none', minWidth: 0 } }

  const plansSection = plans.length > 0 && (
    <Box id="proposal-plans" {...place}>
      <PlansSection
        plans={plans}
        commissionShown={commissionShown}
        onShowCommission={setCommissionShown}
        onView={proposal.status === 'Canceled' ? undefined : () => show('View Proposal')}
        editing={
          editing && {
            onAdd: addPlan,
            choices: planChoices,
            onPick: (letter, choice) => void pickPlan(letter, choice),
            busy: pickingPlan,
            onRemove: (plan) => setAsking({ what: 'remove', plan: plan.letter }),
            onGenerate: () => setAsking({ what: 'generate' }),
          }
        }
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

  const noPlans = (
    <PlansLater
      // On the classic page the button is in the build panel, always in view.
      action={
        workspace &&
        open && (
          <Button
            variant="outlined"
            disabled={!canGeneratePlans(saved)}
            loading={generating}
            onClick={() => void generate()}
            sx={{ alignSelf: 'flex-start' }}
          >
            Generate Plans
          </Button>
        )
      }
    >
      {open
        ? `No plans yet. ${canGeneratePlans(saved) ? 'Generate them' : 'Add equipment, then generate them'} to compare the ways to pay.`
        : 'No plans were generated.'}
    </PlansLater>
  )
  const orderBlock = (
    <>
      <Box
        sx={{
          display: 'grid',
          alignItems: 'start',
          gap: { xs: 2, lg: 3 },
          gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${layout.pairedCardMinWidth}px), 1fr))`,
        }}
      >
        {!asOrder && plansSection}
        <Box id="proposal-documents" {...place}>
          <Box sx={{ display: 'grid', gap: { xs: 2, lg: 3 } }}>
            <ProposalSection title="Documents and order">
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
                          {!readOnly && status !== 'Signed' && (
                            <Button
                              size="small"
                              variant={status === 'Not Sent' ? 'contained' : 'outlined'}
                              aria-label={`${status === 'Sent' ? 'Send Again' : 'Send'}: ${documentNames[document]}`}
                              onClick={() => setAsking({ what: 'document', document })}
                            >
                              {status === 'Sent' ? 'Send Again' : 'Send'}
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
                      {withDealer ? (
                        <StatusChip
                          label={
                            proposal.orderStatus === 'Attention Required'
                              ? 'Attention Required'
                              : ready
                                ? 'Ready'
                                : 'Not Ready'
                          }
                          tone={
                            proposal.orderStatus === 'Attention Required'
                              ? undefined
                              : ready
                                ? 'success'
                                : 'neutral'
                          }
                        />
                      ) : (
                        <StatusChip label={proposal.orderStatus ?? '--'} />
                      )}
                      {!readOnly && saved.submittedOn && (
                        <Button
                          size="small"
                          variant="outlined"
                          component={RouterLink}
                          to={orderPath(proposal)}
                        >
                          View Order
                        </Button>
                      )}
                    </>
                  }
                />
              </RowList>
              {withDealer && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {!asOrder && (
                    <Button variant="outlined" onClick={() => setAsking({ what: 'cancel' })}>
                      Cancel Proposal
                    </Button>
                  )}
                  <Button variant="contained" disabled={!ready} onClick={() => setAsking({ what: 'submit' })}>
                    Submit Order
                  </Button>
                </Box>
              )}
            </ProposalSection>
            <ProposalSection title="Order Documents">
              <RowList label="Order Documents">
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
            </ProposalSection>
          </Box>
        </Box>
      </Box>
      <Box id="proposal-checklist" {...place}>
        <OrderChecklist
          plan={plans[0]}
          saved={checklist}
          locked={!withDealer}
          id={checklistId}
          onState={setChecklistState}
          onSave={async (answers) => {
            try {
              await finish(actions.saveChecklist(answers), 'Checklist saved.')
            } catch (error) {
              // Also said here, as the checklist can be out of sight.
              setDone("Couldn't save the checklist. Check your connection and try again.")
              throw error
            }
          }}
        />
      </Box>
    </>
  )

  const costsButton = (
    <Button variant="outlined" onClick={() => setHideCosts(!hideCosts)}>
      {hideCosts ? 'Show Costs' : 'Hide Costs'}
    </Button>
  )

  return (
    <Box
      ref={root}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: { xs: 2, lg: 3 },
        minWidth: 0,
        mb: readOnly ? undefined : 'calc(-1 * var(--page-pad-bottom, 0px))',
      }}
    >
      {asOrder && proposal.orderStatus ? (
        <OrderHeading order={{ ...proposal, orderStatus: proposal.orderStatus }} />
      ) : ownPage ? (
        <ProposalHeader
          title={proposal.proposalName}
          status={proposal.status}
          onEditName={editing && (() => editing.onEdit('name'))}
          detail={[account.name, site.address, account.phone, account.email].filter(Boolean).join(' · ')}
          facts={[
            ['Proposal #', number],
            ['Type', proposal.type],
            [
              'Site #',
              <Link
                key="site"
                component={RouterLink}
                to={accountPath(account.accountNumber, 'details', site.siteNumber)}
              >
                {site.siteNumber}
              </Link>,
            ],
            ['Utility', site.utility || '--'],
            ['Updated', formatDate(proposal.lastModified)],
          ]}
          actions={
            <>
              <FormControlLabel
                control={<Switch checked={newLayout} onChange={(_, on) => setNewLayout(on)} />}
                label="New layout"
              />
              {costsButton}
              {open && (
                <Button variant="outlined" component={RouterLink} to={`${proposalPath(proposal)}/edit`}>
                  Edit
                </Button>
              )}
            </>
          }
        />
      ) : (
        <RecordHeading
          title={proposal.proposalName}
          status={proposal.status}
          detail={`Proposal ${number} · ${proposal.type}`}
          actions={costsButton}
        />
      )}

      {ownPage && !workspace && (
        <BuildPanel
          build={buildFromSaved(saved, site)}
          designStatus={proposal.designStatus}
          onDownloadDesign={() => show('Download Design')}
          generate={
            open
              ? {
                  onGenerate: () => (plans.length ? setAsking({ what: 'generate' }) : void generate()),
                  busy: generating,
                  disabledReason: canGeneratePlans(saved) ? undefined : 'Add equipment first.',
                  note: plans.length ? 'Replaces the current plans.' : undefined,
                }
              : undefined
          }
        />
      )}

      {!readOnly && (
        <Card
          component="section"
          aria-label="Next step"
          id={ownPage ? proposalAnchor('overview') : undefined}
          tabIndex={-1}
          sx={{
            p: { xs: 2, sm: 3 },
            scrollMarginTop: belowHeader,
            '&:focus': { outline: 'none' },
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
      )}

      {workspace && (
        <ProposalWorkspace
          tab={workspaceTab}
          onTab={setWorkspaceTab}
          saved={saved}
          site={site}
          hideCosts={hideCosts}
          onHideCosts={setHideCosts}
          commissionShown={commissionShown}
          onShowCommission={setCommissionShown}
          editing={editing}
          plans={plansSection || (proposal.status === 'Draft' && noPlans)}
          order={accepted ? orderBlock : undefined}
          onDownloadDesign={() => show('Download Design')}
          onDesignRequest={open && openRequest && !office ? () => openRequest('design') : undefined}
        />
      )}

      {!asOrder && !workspace && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            gap: { xs: 2, lg: 3 },
            // The cards go by the room beside the menus, not the window's.
            containerType: 'inline-size',
          }}
        >
          {/* On the proposal's own page this is in its card and the build panel. */}
          {!ownPage && (
            <ProposalOverview
              saved={saved}
              account={account}
              site={site}
              onDownloadDesign={() => show('Download Design')}
            />
          )}
          <ProposalDetails
            saved={saved}
            site={site}
            hideCosts={hideCosts}
            editing={editing}
            commissionShown={commissionShown}
            onShowCommission={setCommissionShown}
          />
        </Box>
      )}

      {!workspace && !accepted && plansSection}
      {!workspace && ownPage && !plans.length && noPlans}

      {accepted && !workspace && orderBlock}
      {!accepted && !workspace && ownPage && <OrderLater canceled={proposal.status === 'Canceled'} />}

      {!readOnly && (
        <RecordFooter
          label="Proposal actions"
          factsLabel="This proposal"
          facts={[
            ['Proposal #', number],
            ['EC', proposal.accountRep],
            ['PH', repPhone || '--'],
            ['Name', account.name],
            ['Status', proposal.status],
          ]}
          backTo={accountPath(account.accountNumber, asOrder ? 'orders' : 'proposals', site.siteNumber)}
        >
          {office && proposal.status !== 'Canceled' && (
            <Button variant="outlined" onClick={completeDesign}>
              Design Complete
            </Button>
          )}
          {open && openRequest && !office && (
            <Button variant="outlined" onClick={() => openRequest('design')}>
              Design Request
            </Button>
          )}
          <ActionsMenu
            label="More"
            fullLabel="More actions"
            actions={[
              ...(openRequest && proposal.status !== 'Canceled'
                ? [
                    // Live's name for it once the button is gone.
                    ...((open && !office) || (office && !office.isDrm)
                      ? []
                      : [{ label: 'Design Request Support', onSelect: () => openRequest('design') }]),
                    { label: 'Request Site Survey', onSelect: () => openRequest('survey') },
                    ...(office && !office.isDrm
                      ? [
                          { label: 'Site Survey Complete', onSelect: () => openRequest('survey complete') },
                          { label: 'Design Complete', onSelect: completeDesign },
                        ]
                      : []),
                  ]
                : []),
              comingSoon('Copy Proposal'),
              ...(proposal.status === 'Canceled' || asOrder
                ? []
                : [{ label: 'Cancel Proposal', onSelect: () => setAsking({ what: 'cancel' }) }]),
              office ? { label: 'View History', onSelect: office.onHistory } : comingSoon('View History'),
              comingSoon('View Design Guidelines'),
              comingSoon('View Financing Matrix'),
              {
                label: 'Back to Account',
                onSelect: () => void navigate(accountPath(account.accountNumber, 'details', site.siteNumber)),
              },
            ]}
          />
          {open && (
            <Button variant="contained" loading={saving} onClick={() => void saveAll()}>
              Save
            </Button>
          )}
          {accepted && (
            <>
              {/* Both stay off while the order is with the office. */}
              <Button
                type="submit"
                form={checklistId}
                variant="outlined"
                disabled={!checklistState.dirty}
                loading={checklistState.saving}
              >
                Save Checklist
              </Button>
              <Button variant="contained" disabled={!ready} onClick={() => setAsking({ what: 'submit' })}>
                Submit Order
              </Button>
            </>
          )}
        </RecordFooter>
      )}

      {asking?.what === 'part' && (
        <ProposalPartDialog
          part={asking.part}
          addedOnly={asking.addedOnly}
          saved={saved}
          site={site}
          setup={asking.setup}
          hideCosts={hideCosts}
          onPriceAdjustment={() => show('Request Price Adjustment')}
          onSave={async (content) => {
            await saveContent(content)
            close()
          }}
          onClose={close}
        />
      )}
      {asking?.what === 'plan' && (
        <PlanDialog
          letter={asking.letter}
          choices={asking.setup.system.choices.plans}
          onSave={async (choice) => {
            await finish(actions.changePlan(asking.letter, choice), `Plan ${asking.letter} saved.`)
            close()
          }}
          onClose={close}
        />
      )}
      {asking?.what === 'loss' && (
        <SystemLossDialog
          array={`Array ${asking.array + 1}`}
          losses={saved.content.arrays[asking.array].losses}
          clearsPlans={plans.length > 0}
          onSave={async (losses) => {
            const arrays = saved.content.arrays.map((a, i) => (i === asking.array ? { ...a, losses } : a))
            await saveContent({ ...saved.content, arrays, note: '' })
            close()
          }}
          onClose={close}
        />
      )}
      {asking?.what === 'backfeed' && (
        <BackfeedDialog
          panel={saved.content.mainServicePanel ?? site.mainService}
          work={saved.breakdown.mainService}
          powerOutput={saved.breakdown.powerOutput}
          onSave={async (mainServicePanel) => {
            await saveContent({ ...saved.content, mainServicePanel, note: '' })
            close()
          }}
          onClose={close}
        />
      )}
      {asking?.what === 'note' && (
        <ProposalNoteDialog
          proposalNumber={number}
          onSave={async (note) => {
            await finish(actions.addNote(note), 'Note added.')
            close()
          }}
          onClose={close}
        />
      )}
      {asking?.what === 'remove' && (
        <ConfirmDialog
          title={`Remove Plan ${asking.plan}?`}
          confirmLabel="Remove"
          failedMessage="Couldn't remove the plan. Check your connection and try again."
          onConfirm={() => finish(actions.removePlan(asking.plan), `Plan ${asking.plan} removed.`)}
          onClose={close}
        >
          <Typography>You can add another plan in its place.</Typography>
        </ConfirmDialog>
      )}
      {asking?.what === 'generate' && (
        <ConfirmDialog
          title="Generate the plans again?"
          confirmLabel="Generate Plans"
          failedMessage="Couldn't generate the plans. Check your connection and try again."
          onConfirm={() => finish(actions.generatePlans(), 'Plans generated.')}
          onClose={close}
        >
          <Typography>This replaces the current plans with your default ones.</Typography>
        </ConfirmDialog>
      )}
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
          closeLabel="Keep It"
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
      {asking?.what === 'design' && (
        <ConfirmDialog
          title="Design Complete"
          confirmLabel="Mark Complete"
          failedMessage="Couldn't mark the design complete. Check your connection and try again."
          onConfirm={() => finish(actions.completeDesign(), 'Design marked complete.')}
          onClose={close}
        >
          <Typography>{proposal.accountRep} will be told that the design is complete.</Typography>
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
      <Snackbar
        open={done !== null}
        autoHideDuration={4000}
        onClose={() => setDone(null)}
        message={done}
        // Above the footer.
        sx={{ mb: 8 }}
      />
      {notice}
    </Box>
  )
}
