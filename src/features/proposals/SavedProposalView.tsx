import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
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
  type MenuAction,
  StatusChip,
  useNotYetBuilt,
} from '../../components/data'
import { accountPath } from '../../lib/paths'
import { layout } from '../../theme'
import { useAccountRequests } from '../accounts/accountRequests'
import { RecordFooter } from '../accounts/RecordFooter'
import { RecordHeading } from '../accounts/RecordHeading'
import { OrderFixes } from '../orders/OrderFixes'
import { OrderHeading } from '../orders/OrderHeading'
import { OrderNoteBar } from './OrderNoteBar'
import { OrderSteps } from './OrderSteps'
import { SubmitOrderDialog } from './SubmitOrderDialog'
import { filesOfSaved, useProposalFiles } from './useProposalFiles'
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
import { guardLayoutChange, useNewLayout } from './useNewLayout'
import {
  canGeneratePlans,
  documentNames,
  hasCreditCheck,
  isOpen,
  isSentBack,
  orderWithDealer,
  proposalStep,
  type ProposalStep,
} from './savedProposal'
import { BuildPanel } from './BuildPanel'
import { callToActionSx } from './callToAction'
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
} as const

type Asking =
  | { what: 'submit' | 'cancel' | 'commission' | 'design' | 'creditOverview' }
  | { what: 'share' | 'accept' | 'credit'; plan: string }
  | { what: 'part'; part: EditPart; addedOnly?: boolean }
  | { what: 'plan'; letter: string }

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
  /** Its files. Left out inside an order, whose steps list them. */
  files?: ReactNode
  /** Shows only the order still to submit: the next step, what was accepted and the order's steps. */
  asOrder?: boolean
  /** On an order's page in the office: everything is there to see, and only documents can be added. */
  readOnly?: boolean
  /** For the office and the DRM, who complete designs. The menu under More is also different for each. */
  office?: { onHistory: () => void; isDrm: boolean }
}

/**
 * A saved proposal, from its first draft to its order. Its own page has a card at the top, a menu of its
 * parts on the left (useProposalMenu) and the build on the right (BuildPanel). Says what to do next, then has the live portal's cards in its order: the
 * system and its price, the plans, and once one is accepted, its order's steps (OrderSteps). Each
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
  files,
  asOrder = false,
  readOnly = false,
  office,
}: SavedProposalViewProps) {
  const { proposal, plans, removedPlans } = saved
  const number = proposal.proposalNumber
  const open = !readOnly && isOpen(proposal)
  const withDealer = !readOnly && orderWithDealer(proposal)
  const sentBack = withDealer && isSentBack(proposal)
  const accepted = proposal.status === 'Accepted'
  const step = proposalStep(saved)

  const [done, setDone] = useState<string | null>(null)
  const [asking, setAsking] = useState<Asking | null>(null)
  /** Kept apart from the others: sharing opens over it, and goes back to it. */
  const [previewing, setPreviewing] = useState<string | null>(null)
  const [reading, setReading] = useState<ProposalDocument | null>(null)
  const [generating, setGenerating] = useState(false)
  const [pickingPlan, setPickingPlan] = useState(false)
  /** What is typed in the order note's box. Null while it's as it was saved. */
  const [noteDraft, setNoteDraft] = useState<string | null>(null)
  // One note before the order is submitted. After that they go back and forth, each added by itself.
  const oneNote = withDealer && !sentBack
  const savedNote = oneNote ? (saved.orderNotes.at(-1)?.note ?? '') : ''
  const note = noteDraft ?? savedNote
  const noteChanged = oneNote && note.trim() !== savedNote
  const saveNote = async () => {
    await actions.saveOrderNote(note)
    setNoteDraft(null)
  }
  const orderFiles = useProposalFiles(filesOfSaved(saved, account.name, actions), { quiet: true })
  const openRequest = useAccountRequests()
  const navigate = useNavigate()
  const { show, notice } = useNotYetBuilt()
  const [costsShown, setCostsShown] = useCostsShown()
  const hideCosts = !costsShown
  const newLayout = useNewLayout()
  // The order page and the office's read-only view keep the classic layout.
  const workspace = newLayout && !asOrder && !readOnly
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>(accepted ? 'order' : 'proposal')
  // Hidden to start with, in case the customer is looking on.
  const [commissionShown, setCommissionShown] = useState(false)
  /** Every plan again, after one was accepted. */
  const [allPlans, setAllPlans] = useState(false)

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
  // The switch is in the Account drop-down, so it can be used in the middle of a change.
  useEffect(
    () => guardLayoutChange((change) => (form.current ? form.current.whenSaved(change) : change())),
    [],
  )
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
          ...(accepted ? [{ id: 'order' as const, label: 'Order' }] : []),
        ],
        current: ({ proposal: 'system', plans: 'plans', order: 'order' } as const)[workspaceTab],
        onPick: (id) => setWorkspaceTab(id === 'plans' || id === 'order' ? id : 'proposal'),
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
          ...(files ? [{ id: 'files' as const, count: saved.files.length }] : []),
          { id: 'plans', count: plans.length },
          // An order starts once a plan is accepted.
          ...(accepted
            ? [{ id: 'order' as const, label: withDealer && !sentBack ? 'Submit Order' : 'Order' }]
            : []),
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
  const everyPlan = [...plans, ...saved.otherPlans].toSorted((a, b) => a.letter.localeCompare(b.letter))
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
        <Button variant="contained" sx={callToActionSx} onClick={() => setAsking({ what: 'submit' })}>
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
            setWorkspaceTab(action)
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
    // Those that weren't picked are only to look at.
    if (proposal.status === 'Canceled' || !plans.includes(plan)) return []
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
        disabled: !withDealer,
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
        others={{ plans: saved.otherPlans, shown: allPlans, onShow: setAllPlans }}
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
    <Box
      sx={{
        display: 'grid',
        alignItems: 'start',
        gap: 1.5,
        // All the plans take the full width, and the steps go under them.
        gridTemplateColumns: allPlans
          ? 'minmax(0, 1fr)'
          : `repeat(auto-fit, minmax(min(100%, ${layout.pairedCardMinWidth}px), 1fr))`,
      }}
    >
      {/* What was accepted, beside what's left to do about it. */}
      {plansSection}
      <OrderSteps
        saved={saved}
        readOnly={readOnly}
        fileButtons={orderFiles.buttons}
        noteDraft={note}
        onNoteDraft={setNoteDraft}
        onAddNote={readOnly ? undefined : actions.addOrderNote}
        onShare={setReading}
        onSubmit={() => setAsking({ what: 'submit' })}
        onCancel={() => setAsking({ what: 'cancel' })}
      />
    </Box>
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
          // Always here, for as long as there's something to cancel. An accepted one has a button too (OrderSteps).
          ...(proposal.status === 'Canceled'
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
        p: 1.5,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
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
  const submitLabel = sentBack ? 'Submit Again' : 'Submit Order'
  const headerActions = (
    <>
      {/* The New Layout has no Your Build, where this is otherwise. */}
      {withDealer && workspace && (
        <Button
          size="small"
          variant="contained"
          sx={callToActionSx}
          onClick={() => setAsking({ what: 'submit' })}
        >
          {submitLabel}
        </Button>
      )}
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
        gap: 1.5,
        minWidth: 0,
        mb: ownPage || readOnly || noteChanged ? undefined : 'calc(-1 * var(--page-pad-bottom, 0px))',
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
          files={files}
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
                : 'Turn off New Layout in the Account drop-down to change the type.'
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
          submit={
            withDealer ? { label: submitLabel, onSubmit: () => setAsking({ what: 'submit' }) } : undefined
          }
        />
      )}

      {!readOnly && !onForm && nextStep}

      {/* The one thing to do, so it comes before the proposal itself. */}
      {sentBack && (
        <OrderFixes
          saved={saved}
          customer={account.name}
          actions={actions}
          onSubmit={() => setAsking({ what: 'submit' })}
        />
      )}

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
          files={files}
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
            gap: 1.5,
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
            files={files}
            // On its own page the build panel's dollar sign opens it.
            commission={ownPage ? undefined : { shown: commissionShown, onShow: setCommissionShown }}
          />
        </Box>
      )}

      {!workspace && !onForm && !accepted && plansSection}
      {!workspace && !onForm && ownPage && !plans.length && noPlans}

      {accepted && !workspace && orderBlock}
      {oneNote && (
        <OrderNoteBar
          changed={noteChanged}
          onSave={() => finish(saveNote(), 'Saved.')}
          onCancel={() => setNoteDraft(null)}
        />
      )}

      {/* The Save bar takes its place while the note isn't saved. */}
      {asOrder && !readOnly && !noteChanged && (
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
            <Button variant="contained" sx={callToActionSx} onClick={() => setAsking({ what: 'submit' })}>
              Submit Order
            </Button>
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
          plans={allPlans ? everyPlan : plans}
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
      {asking?.what === 'submit' && (
        <SubmitOrderDialog
          saved={saved}
          onSubmit={async () => {
            // One that was typed but not saved is meant for the order too.
            if (noteChanged) await saveNote()
            else if (!oneNote && note.trim()) {
              await actions.addOrderNote(note.trim())
              setNoteDraft(null)
            }
            await finish(actions.submitOrder(), 'Order submitted.')
          }}
          onClose={close}
        />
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
      {orderFiles.windows}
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
