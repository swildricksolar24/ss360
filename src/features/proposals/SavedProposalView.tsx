import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import FormControlLabel from '@mui/material/FormControlLabel'
import Snackbar from '@mui/material/Snackbar'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import type { ProposalActions } from '../../api/proposals'
import type {
  Account,
  NewProposal,
  PlanChoice,
  ProposalDocument,
  ProposalPlan,
  SavedProposal,
  Site,
} from '../../api/types'
import {
  ActionsMenu,
  ConfirmDialog,
  ListRow,
  type MenuAction,
  RowList,
  StatusChip,
  useNotYetBuilt,
} from '../../components/data'
import { formatDate } from '../../lib/format'
import { accountPath, orderPath } from '../../lib/paths'
import { layout } from '../../theme'
import { useAccountRequests } from '../accounts/accountRequests'
import { RecordFooter } from '../accounts/RecordFooter'
import { RecordHeading } from '../accounts/RecordHeading'
import { OrderHeading } from '../orders/OrderHeading'
import { OrderChecklist, type ChecklistState } from './OrderChecklist'
import { isComplete } from './checklistQuestions'
import { drawnArrays, hasPicture, useDownloadDesign } from './designPicture'
import { NewProposalView, type ProposalFormHandle } from './NewProposalView'
import { DocumentPreview } from './DocumentPreview'
import { lenderSite } from './lenderSites'
import { PlanDialog } from './PlanDialog'
import {
  AcceptPlanDialog,
  CancelProposalDialog,
  CreditCheckDialog,
  CreditOverviewDialog,
} from './PlanWindows'
import { ProposalPreview } from './ProposalPreview'
import { SharePlanDialog } from './SharePlanDialog'
import { PlansSection } from './PlansSection'
import { ProposalDetails, type ProposalEditing } from './ProposalDetails'
import type { ProposalSetup } from './proposalFigures'
import { ProposalOverview } from './ProposalOverview'
import { ProposalPartDialog, type EditPart } from './ProposalPartDialog'
import { ProposalWorkspace, type WorkspaceTab } from './ProposalWorkspace'
import { useCostsShown } from './useCostsShown'
import { useNewLayout } from './useNewLayout'
import {
  canGeneratePlans,
  canSubmitOrder,
  documentNames,
  hasCreditCheck,
  isOpen,
  orderWithDealer,
  proposalStep,
  type ProposalStep,
} from './savedProposal'
import { UploadDocumentsDialog } from './UploadDocumentsDialog'
import { ProposalSection } from './ProposalSection'
import { BuildPanel } from './BuildPanel'
import { GeneratePlansButton } from './GeneratePlansButton'
import { PlansLater } from './LaterSections'
import { buildFromSaved } from './proposalBuild'
import { ProposalHeader } from './ProposalHeader'
import { proposalAnchor, useShowInProposalMenu, type ProposalMenuState } from './proposalMenu'
import { formFromProposal, hasSystem, itemLists } from './newProposal'
import { CommissionDialog } from './CommissionDialog'
import { belowHeader } from '../accounts/stickyHeader'
import { goToSection } from '../accounts/useSectionOnScreen'

const stepTone = { need: 'warning', wait: 'info', done: 'neutral' } as const
const documents: ProposalDocument[] = ['agreement', 'utilityPacket']
/** Live has another name for its own financing. */
const creditTitle = (company: string) => (company === 'STF' ? 'Credit Check History' : 'Credit Overview')
/** Where the next step's button scrolls to. */
const places = {
  plans: ['proposal-plans', 'See the plans'],
  documents: ['proposal-documents', 'See the documents'],
  checklist: ['proposal-checklist', 'Go to the Checklist'],
} as const

type Asking =
  | { what: 'submit' | 'cancel' | 'commission' | 'upload' | 'design' | 'creditOverview' }
  | { what: 'share' | 'accept' | 'credit'; plan: string }
  | { what: 'part'; part: EditPart; addedOnly?: boolean }
  | { what: 'plan'; letter: string }
  | { what: 'document'; document: ProposalDocument }

export interface SavedProposalViewProps {
  saved: SavedProposal
  account: Account
  site: Site
  actions: ProposalActions
  /** The account rep's phone, for an order's footer. */
  repPhone?: string
  /** The equipment and plans on offer. Left out where nothing can be edited. */
  setup?: ProposalSetup
  /** People on the account to share with. */
  contactEmails?: string[]
  /** The site's notes. Left out inside an order, whose account has them. */
  notes?: ReactNode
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
 * system's fields are open to change until a plan is accepted (NewProposalView).
 */
export function SavedProposalView({
  saved,
  account,
  site,
  actions,
  repPhone,
  setup,
  contactEmails = [],
  notes,
  asOrder = false,
  readOnly = false,
  office,
}: SavedProposalViewProps) {
  const { proposal, plans, removedPlans, checklist } = saved
  const number = proposal.proposalNumber
  const open = !readOnly && isOpen(proposal)
  const withDealer = !readOnly && orderWithDealer(proposal)
  const accepted = proposal.status === 'Accepted'
  const step = proposalStep(saved)
  const ready = canSubmitOrder(saved)

  const [done, setDone] = useState<string | null>(null)
  const [asking, setAsking] = useState<Asking | null>(null)
  /** Kept apart from the others: sharing opens over it, and goes back to it. */
  const [previewing, setPreviewing] = useState<string | null>(null)
  const [reading, setReading] = useState<ProposalDocument | null>(null)
  const [generating, setGenerating] = useState(false)
  const [pickingPlan, setPickingPlan] = useState(false)
  const [checklistState, setChecklistState] = useState<ChecklistState>({ dirty: false, saving: false })
  const checklistId = useId()
  const openRequest = useAccountRequests()
  const navigate = useNavigate()
  const { show, notice } = useNotYetBuilt()
  const [costsShown, setCostsShown] = useCostsShown()
  const hideCosts = !costsShown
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
  // While it can still change, the classic page is the form itself, its fields always open.
  const onForm = ownPage && open && !workspace && setup !== undefined
  const form = useRef<ProposalFormHandle>(null)
  /** Asks about unsaved changes first: this would leave them behind. */
  const whenSaved = (run: () => void) => (form.current ? form.current.whenSaved(run) : run())
  // Opens at the top, or at the part the address names (the plans, just after generating them).
  useEffect(() => {
    if (!ownPage) return
    if (startAt) goToSection(startAt, { smooth: false, focus: false })
    else root.current?.closest('main')?.scrollTo?.(0, 0)
  }, [ownPage, startAt])
  const menu: ProposalMenuState = workspace
    ? {
        entries: [
          { id: 'system', label: 'Proposal' },
          { id: 'plans', count: plans.length },
          ...(accepted ? [{ id: 'documents' as const, label: 'Order' }] : []),
        ],
        current: ({ proposal: 'system', plans: 'plans', order: 'documents' } as const)[workspaceTab],
        onPick: (id) => setWorkspaceTab(id === 'plans' ? 'plans' : id === 'documents' ? 'order' : 'proposal'),
      }
    : {
        entries: [
          ...(hasSystem(saved.content.kind)
            ? [
                {
                  id: 'system' as const,
                  fill: saved.breakdown.arrays.length ? ('full' as const) : ('empty' as const),
                },
              ]
            : []),
          ...itemLists.map((id) => ({ id, count: saved.breakdown[id].length })),
          { id: 'warranty' },
          { id: 'price' },
          { id: 'display' },
          ...(notes ? [{ id: 'notes' as const }] : []),
          { id: 'plans', count: plans.length },
          // An order starts once a plan is accepted.
          ...(accepted ? [{ id: 'documents' as const }, { id: 'checklist' as const }] : []),
        ],
      }
  // The form says what is on it itself.
  useShowInProposalMenu(ownPage && !onForm ? menu : null)

  /** What the last save answered with. */
  const latest = useRef<SavedProposal>(null)
  const close = () => setAsking(null)
  const askedPlan = asking && 'plan' in asking ? plans.find((p) => p.letter === asking.plan) : undefined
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

  async function saveContent(content: NewProposal) {
    const now = await actions.saveContent(content)
    latest.current = now
    setDone(plans.length && !now.plans.length ? 'Saved. Generate the plans again for new prices.' : 'Saved.')
    return now
  }
  const editing: ProposalEditing | undefined =
    open && setup ? { onEdit: (part, addedOnly) => setAsking({ what: 'part', part, addedOnly }) } : undefined
  /** For what is done with one plan. Saving changes first can take the plans away. */
  const withPlan = (plan: string, run: () => void) => {
    latest.current = null
    whenSaved(() => {
      if (!latest.current || latest.current.plans.some((p) => p.letter === plan)) run()
    })
  }
  const preview = ({ letter }: ProposalPlan) => withPlan(letter, () => setPreviewing(letter))
  /** From a plan's own column: saves right away, and its figures follow. */
  async function setPlan(action: Promise<unknown>, message: string) {
    setPickingPlan(true)
    try {
      await finish(action, message)
    } catch {
      setDone("Couldn't change the plan. Check your connection and try again.")
    }
    setPickingPlan(false)
  }
  const pickPlan = (letter: string, choice: PlanChoice) =>
    setPlan(actions.changePlan(letter, choice), `Plan ${letter} updated.`)
  const removePlan = ({ letter }: ProposalPlan) =>
    setPlan(actions.removePlan(letter), `Plan ${letter} removed.`)
  /** One that was taken off comes back as it was. A new one asks for its company first. */
  const addPlan = (letter: string) =>
    removedPlans.some((p) => p.letter === letter)
      ? void setPlan(actions.restorePlan(letter), `Plan ${letter} added back.`)
      : setAsking({ what: 'plan', letter })
  // The form saves what was changed first.
  const startGenerating = () => (form.current ? form.current.generatePlans() : void generate())

  const stepButton = (action: NonNullable<ProposalStep['action']>) => {
    const first = hasSystem(saved.content.kind) ? 'system' : 'batteries'
    if (action === 'edit')
      return (
        <Button
          variant="contained"
          onClick={() => (workspace ? editing?.onEdit(first) : goToSection(proposalAnchor(first)))}
        >
          Add Equipment
        </Button>
      )
    if (action === 'generate')
      return (
        <GeneratePlansButton
          state={canGeneratePlans(saved) ? 'ready' : 'off'}
          busy={generating}
          onClick={startGenerating}
        />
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

  const design = { image: saved.content.designImage, location: saved.content.designLocation }
  const download = useDownloadDesign()
  async function downloadDesign() {
    const picture = { ...design, arrays: drawnArrays(saved.breakdown.arrays) }
    if (!hasPicture(picture)) return setDone('There is no design to download yet.')
    try {
      await download(picture, number)
    } catch {
      setDone("Couldn't download the design. Try again.")
    }
  }

  const comingSoon = (label: string) => ({ label, onSelect: () => show(label) })
  const place = { tabIndex: -1, sx: { scrollMarginTop: belowHeader, outline: 'none', minWidth: 0 } }

  /** Live's menu, in its order. What can't be done yet is gray, as there. */
  const planActions = (plan: ProposalPlan): MenuAction[] => {
    const { letter, company } = plan
    const website = lenderSite(company)
    if (proposal.status === 'Canceled') return []
    const service = saved.content.kind === 'service'
    const documentAction = (document: ProposalDocument) => ({
      label: documentNames[document],
      disabled: !accepted,
      onSelect: () => setReading(document),
    })
    return [
      { label: 'Preview / Share / Print Proposal', onSelect: () => preview(plan) },
      {
        label: 'Accept Proposal',
        disabled: !open,
        onSelect: () => withPlan(letter, () => setAsking({ what: 'accept', plan: letter })),
      },
      ...(service ? [] : documents.map(documentAction)),
      {
        label: 'Submit Order',
        disabled: !withDealer || !ready,
        onSelect: () => setAsking({ what: 'submit' }),
      },
      { label: 'Cancel Proposal', disabled: readOnly, onSelect: () => setAsking({ what: 'cancel' }) },
      ...(service
        ? []
        : [
            {
              label: 'Go to Financing Company Website',
              disabled: !website,
              onSelect: () => void window.open(website, '_blank', 'noopener,noreferrer'),
            },
          ]),
      ...(service || letter !== 'A'
        ? []
        : [
            {
              label: 'Perform Credit Check',
              disabled: readOnly || !hasCreditCheck(plan),
              onSelect: () => setAsking({ what: 'credit', plan: letter }),
            },
            {
              label: creditTitle(company),
              disabled: saved.credit?.company !== company,
              onSelect: () => setAsking({ what: 'creditOverview' }),
            },
          ]),
    ]
  }

  const plansSection = plans.length > 0 && (
    <Box id="proposal-plans" {...place}>
      <PlansSection
        plans={plans}
        credit={saved.credit}
        commissionShown={commissionShown}
        onShowCommission={setCommissionShown}
        onView={proposal.status === 'Canceled' ? undefined : preview}
        editing={
          editing && {
            onAdd: addPlan,
            choices: setup?.system.choices.plans,
            onPick: (letter, choice) => void pickPlan(letter, choice),
            busy: pickingPlan,
            removed: removedPlans,
            onRemove: (plan) => void removePlan(plan),
            onHideAll: () => void setPlan(actions.hidePlans(), 'Plans hidden.'),
            onShowAll: () => void setPlan(actions.showPlans(), 'Plans shown.'),
          }
        }
        actionsFor={planActions}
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
                            onClick={() => setReading(document)}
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
          ownBar={ownPage}
          onState={setChecklistState}
          onSave={async (answers) => {
            try {
              await finish(actions.saveChecklist(answers), 'Checklist saved.')
            } catch (error) {
              // Also said here, as the checklist can be out of sight. The green bar says it itself.
              if (!ownPage) setDone("Couldn't save the checklist. Check your connection and try again.")
              throw error
            }
          }}
        />
      </Box>
    </>
  )

  const actionButtons = (
    <>
      {asOrder && office && (
        <Button variant="outlined" onClick={completeDesign}>
          Design Complete
        </Button>
      )}
      <ActionsMenu
        label="More"
        fullLabel="More actions"
        size={ownPage ? 'small' : 'medium'}
        actions={[
          ...(openRequest && proposal.status !== 'Canceled'
            ? [
                // Live's name for it once the proposal is settled. The office has none.
                ...(office && !office.isDrm
                  ? []
                  : [
                      {
                        label: open && !office ? 'Design Request' : 'Design Request Support',
                        onSelect: () => openRequest('design'),
                      },
                    ]),
                { label: 'Request Site Survey', onSelect: () => openRequest('survey') },
                ...(office && !office.isDrm
                  ? [{ label: 'Site Survey Complete', onSelect: () => openRequest('survey complete') }]
                  : []),
                // On an order this is a button for the DRM.
                ...(office && (ownPage || !office.isDrm)
                  ? [{ label: 'Design Complete', onSelect: completeDesign }]
                  : []),
              ]
            : []),
          ...(open ? [comingSoon('Request Price Adjustment')] : []),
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
    </>
  )
  // Only on an order's page for now. Take out `asOrder &&` to have it on the proposal's page again.
  const nextStep = asOrder && (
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
  )
  // The same place for More on every proposal: the far right.
  const headerActions = (
    <>
      {withDealer && (
        <Button
          size="small"
          variant="contained"
          disabled={!ready}
          onClick={() => setAsking({ what: 'submit' })}
        >
          Submit Order
        </Button>
      )}
      <FormControlLabel
        control={<Switch checked={newLayout} onChange={(_, on) => whenSaved(() => setNewLayout(on))} />}
        label="New Layout"
        sx={{ ml: 0, mr: 0.5 }}
      />
      {actionButtons}
    </>
  )
  const costsButton = (
    <Button variant="outlined" onClick={() => setCostsShown(hideCosts)}>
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
        mb: ownPage || readOnly ? undefined : 'calc(-1 * var(--page-pad-bottom, 0px))',
      }}
    >
      {asOrder && proposal.orderStatus ? (
        <OrderHeading order={{ ...proposal, orderStatus: proposal.orderStatus }} />
      ) : onForm ? (
        <NewProposalView
          account={account}
          site={site}
          setup={setup}
          onSave={async (content) => (await saveContent(content)).proposal}
          onGenerate={generate}
          notes={notes}
          page={{
            ref: form,
            proposal: saved,
            actions: headerActions,
            nextStep,
            plans: plansSection || undefined,
            costsShown,
            onShowCosts: setCostsShown,
            onDesignRequest: openRequest && !office ? () => openRequest('design') : undefined,
          }}
        />
      ) : ownPage ? (
        <ProposalHeader
          title={proposal.proposalName}
          onEditName={editing && (() => editing.onEdit('name'))}
          kind={saved.content.kind}
          typeNote={
            open
              ? plans.length
                ? "The type can't be changed once plans are generated."
                : 'Turn off New Layout to change the type.'
              : undefined
          }
          status={proposal.status}
          account={account}
          site={site}
          lastModified={proposal.lastModified}
          actions={headerActions}
        />
      ) : (
        <RecordHeading
          title={proposal.proposalName}
          status={proposal.status}
          detail={`Proposal ${number} · ${proposal.type}`}
          actions={costsButton}
        />
      )}

      {ownPage && !workspace && !onForm && (
        <BuildPanel
          build={buildFromSaved(saved, site)}
          design={design}
          fileName={number}
          designStatus={proposal.designStatus}
          costsShown={costsShown}
          onCommission={() => setAsking({ what: 'commission' })}
        />
      )}

      {!readOnly && !onForm && nextStep}

      {workspace && (
        <ProposalWorkspace
          tab={workspaceTab}
          onTab={setWorkspaceTab}
          saved={saved}
          site={site}
          hideCosts={hideCosts}
          onHideCosts={(hide) => setCostsShown(!hide)}
          commissionShown={commissionShown}
          onShowCommission={setCommissionShown}
          editing={editing}
          plans={plansSection || (proposal.status === 'Draft' && noPlans)}
          order={accepted ? orderBlock : undefined}
          onDownloadDesign={() => void downloadDesign()}
          onDesignRequest={open && openRequest && !office ? () => openRequest('design') : undefined}
        />
      )}

      {!asOrder && !workspace && !onForm && (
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
              onDownloadDesign={() => void downloadDesign()}
            />
          )}
          <ProposalDetails
            saved={saved}
            site={site}
            hideCosts={hideCosts}
            notes={notes}
            // On its own page the build panel's dollar sign opens it.
            commission={ownPage ? undefined : { shown: commissionShown, onShow: setCommissionShown }}
          />
        </Box>
      )}

      {!workspace && !onForm && !accepted && plansSection}
      {!workspace && !onForm && ownPage && !plans.length && noPlans}

      {accepted && !workspace && orderBlock}

      {asOrder && !readOnly && (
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
          backTo={accountPath(account.accountNumber, 'orders', site.siteNumber)}
        >
          {actionButtons}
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

      {asking?.what === 'part' && setup && (
        <ProposalPartDialog
          part={asking.part}
          addedOnly={asking.addedOnly}
          saved={saved}
          site={site}
          setup={setup}
          hideCosts={hideCosts}
          costs={{ shown: costsShown, onShow: setCostsShown }}
          onSave={async (content) => {
            await saveContent(content)
            close()
          }}
          onClose={close}
        />
      )}
      {asking?.what === 'commission' && (
        <CommissionDialog
          value={formFromProposal(saved.content)}
          totals={{
            baseCost: saved.breakdown.baseCost,
            extraCost: saved.breakdown.fees.reduce((sum, fee) => sum + fee.amount, 0),
            kw: saved.breakdown.arrays.reduce((sum, a) => sum + a.kw, 0),
          }}
          hasSystem={hasSystem(saved.content.kind)}
          costs={{ shown: costsShown, onShow: setCostsShown }}
          onClose={close}
        />
      )}
      {asking?.what === 'plan' && setup && (
        <PlanDialog
          letter={asking.letter}
          choices={setup.system.choices.plans}
          onSave={async (choice) => {
            await finish(actions.changePlan(asking.letter, choice), `Plan ${asking.letter} saved.`)
            close()
          }}
          onClose={close}
        />
      )}
      {previewing && (
        <ProposalPreview
          proposalNumber={number}
          plans={plans}
          letter={previewing}
          onPick={setPreviewing}
          onShare={open ? () => setAsking({ what: 'share', plan: previewing }) : undefined}
          onSay={setDone}
          onClose={() => setPreviewing(null)}
        />
      )}
      {reading && plans.length > 0 && (
        <DocumentPreview
          document={reading}
          proposalNumber={number}
          letter={plans[0].letter}
          status={proposal[reading]}
          signer={saved.signers[reading]}
          onSend={
            readOnly || proposal[reading] === 'Signed'
              ? undefined
              : () => finish(actions.sendDocument(reading), `${documentNames[reading]} sent.`)
          }
          onClose={() => setReading(null)}
        />
      )}
      {asking?.what === 'share' && askedPlan && (
        <SharePlanDialog
          plan={askedPlan}
          proposalNumber={number}
          account={account}
          consultant={proposal.accountRep}
          company={setup?.dealer.nameInProposal ?? ''}
          contactEmails={contactEmails}
          onShare={(share) =>
            finish(
              actions.sharePlan(askedPlan.letter, share),
              `Plan ${askedPlan.letter} shared by ${[share.email && 'email', share.text && 'text'].filter(Boolean).join(' and ')}.`,
            )
          }
          onClose={close}
        />
      )}
      {asking?.what === 'accept' && askedPlan && (
        <AcceptPlanDialog
          saved={saved}
          plan={askedPlan}
          onAccept={(options) =>
            finish(actions.acceptPlan(askedPlan.letter, options), `Plan ${askedPlan.letter} accepted.`)
          }
          onClose={close}
        />
      )}
      {asking?.what === 'credit' && askedPlan && (
        <CreditCheckDialog
          plan={askedPlan}
          account={account}
          credit={saved.credit}
          onSend={() => finish(actions.checkCredit(), 'Credit application sent.')}
          onClose={close}
        />
      )}
      {asking?.what === 'creditOverview' && saved.credit && (
        <CreditOverviewDialog
          title={creditTitle(saved.credit.company)}
          credit={saved.credit}
          onClose={close}
        />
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
        <CancelProposalDialog
          proposal={proposal}
          onCancel={(tell) => finish(actions.cancel(tell), `Proposal ${number} canceled.`)}
          onClose={close}
        />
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
