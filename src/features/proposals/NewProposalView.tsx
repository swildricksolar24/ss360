import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { useEffect, useId, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import type {
  Account,
  NewDesignRequest,
  NewProposal,
  Proposal,
  ProposalPart,
  SavedProposal,
  Site,
  WarrantyType,
  NewSurveyRequest,
} from '../../api/types'
import { ActionsMenu, ConfirmDialog, useNotYetBuilt } from '../../components/data'
import {
  CheckboxGroup,
  FieldGrid,
  FormActions,
  FormPage,
  RadioCards,
  SelectField,
  TextField,
  UnsavedChangesDialog,
  useActionBarSlot,
  useFormSending,
  useUnsavedChanges,
} from '../../components/form'
import { proposalPath } from '../../lib/paths'
import { DesignRequestDialog } from '../requests/DesignRequestDialog'
import { SurveyRequestDialog } from '../requests/SurveyRequestDialog'
import { proposalParts } from '../settings/proposalParts'
import { goToFirstError } from '../../components/form/firstError'
import { CatalogDialog } from './CatalogDialog'
import { ItemsSection } from './ItemsSection'
import {
  formFromProposal,
  itemLists,
  proposalErrors,
  proposalFromForm,
  proposalLimits,
  sameForm,
  samePrices,
  startingForm,
  warrantyTypes,
  warrantyYears,
  type ItemList,
  type ProposalForm,
} from './newProposal'
import { PriceSection } from './PriceSection'
import { proposalFigures, type ProposalSetup } from './proposalFigures'
import { BackfeedDialog } from './BackfeedDialog'
import { BuildPanel } from './BuildPanel'
import { EquipmentWarrantyFields } from './EquipmentWarrantyFields'
import { OrderLater, PlansLater } from './LaterSections'
import { PowerOutputButton } from './PowerOutput'
import { buildFromForm, hasEquipment } from './proposalBuild'
import { ProposalHeader } from './ProposalHeader'
import { ProposalNameDialog } from './ProposalNameDialog'
import type { ProposalKind } from './proposalKinds'
import { proposalAnchor, useShowInProposalMenu } from './proposalMenu'
import { ProposalSection } from './ProposalSection'
import { ProposalTypeDialog } from './ProposalTypeDialog'
import { SystemSection } from './SystemSection'
import { useCostsShown } from './useCostsShown'

const customers = [
  { value: 'existing', label: 'Existing Solar Topps Customer' },
  { value: 'new', label: 'New Customer', description: "Solar Topps didn't install their system" },
]

/** What a saved proposal's page can ask of the form on it. */
export interface ProposalFormHandle {
  /** Runs this at once, or once unsaved changes are saved or discarded. */
  whenSaved: (run: () => void) => void
  /** Saves any changes, then makes the plans. Asks first if that replaces some. */
  generatePlans: () => void
}

/** A saved proposal, whose page is the form with more around it. */
export interface SavedOnForm {
  proposal: SavedProposal
  /** At the top right of the page's card. */
  actions: ReactNode
  /** Above the form's cards: what to do next. */
  nextStep: ReactNode
  /** In place of the note that there are none yet. */
  plans: ReactNode
  /** One switch for the prices and the plans. */
  commissionShown: boolean
  onShowCommission: (shown: boolean) => void
  /** One switch for the page and its build panel. */
  costsShown: boolean
  onShowCosts: (shown: boolean) => void
  onDesignRequest?: () => void
  ref: Ref<ProposalFormHandle>
}

export interface NewProposalViewProps {
  account: Account
  site: Site
  setup: ProposalSetup
  /** The type picked for a new proposal. */
  startKind?: ProposalKind
  /** The proposal's page once it's saved. Left out for a new one. */
  page?: SavedOnForm
  /** The account, for a new one. */
  backTo?: string
  /** Saves the proposal and returns it. A new one's own page opens then. Stays with an error if this fails. */
  onSave: (proposal: NewProposal) => Promise<Proposal>
  /** Asks for a design for a new one's site. Left out for people who can't. */
  onDesignRequest?: (request: NewDesignRequest) => Promise<void>
  /** Asks for a survey of a new one's site. */
  onSurveyRequest?: (request: NewSurveyRequest) => Promise<void>
  /** Generates a saved proposal's plans. */
  onGenerate: (proposalNumber: string) => Promise<unknown>
}

/**
 * The form for a new proposal for one site, and the page of a saved one for as long as it can change:
 * its fields are always open, as on the account page. The same 13 parts as the live portal's builder, laid out like the
 * account page: its card at the top, a menu of its parts on the left, and on the right the entire build
 * as it stands, with Design Studio and Generate Plans. Nothing changes until Save or Generate Plans. Leaving with unsaved edits asks first.
 */
export function NewProposalView({
  account,
  site,
  setup,
  startKind = 'solar',
  page,
  backTo,
  onSave,
  onDesignRequest,
  onSurveyRequest,
  onGenerate,
}: NewProposalViewProps) {
  const { catalog, system, dealer, details } = setup
  const { choices } = system
  const kind = site.type === 'Commercial' ? 'commercial' : 'residential'
  const defaults = system.saved.own[kind]

  // What the page opened with, so a refresh in the background doesn't undo typing.
  const editing = page?.proposal
  const [start, setStart] = useState(() =>
    editing
      ? formFromProposal(editing.content)
      : { ...startingForm(defaults, catalog, dealer.showInProposal[kind]), kind: startKind },
  )
  const [form, setForm] = useState(start)
  const [tried, setTried] = useState(false)
  const [picking, setPicking] = useState<ItemList | null>(null)
  const [shownHere, setShownHere] = useState(false)
  const commissionShown = page?.commissionShown ?? shownHere
  const setCommissionShown = page?.onShowCommission ?? setShownHere
  const [checkingPanel, setCheckingPanel] = useState(false)
  const typeLocked = Boolean(editing?.plans.length)
  const [pickingType, setPickingType] = useState(false)
  const [naming, setNaming] = useState(false)
  const [requesting, setRequesting] = useState<'design' | 'survey' | null>(null)
  /** Which request was just sent. */
  const [requested, setRequested] = useState('')
  const [generating, setGenerating] = useState(false)
  const [confirming, setConfirming] = useState(false)
  /** What was asked for while there were unsaved changes. */
  const [waiting, setWaiting] = useState<(() => void) | null>(null)
  const { state: sending, send, reset } = useFormSending()
  const { show, notice } = useNotYetBuilt()
  const navigate = useNavigate()
  const root = useRef<HTMLDivElement>(null)
  const saved = useRef<Proposal>(null)

  const formId = useId()
  const barSlot = useActionBarSlot()

  const dirty = !sameForm(form, start)
  const unsaved = useUnsavedChanges({ dirty, saving: sending === 'sending', save, form: root })
  // The page area keeps its scroll position between pages, so a new page starts from the top. A saved
  // one's page sees to that itself.
  const isNew = !page
  useEffect(() => {
    if (isNew) root.current?.closest('main')?.scrollTo?.(0, 0)
  }, [isNew])

  const set = (update: Partial<ProposalForm>) => setForm((f) => ({ ...f, ...update }))
  const errors = tried ? proposalErrors(form, catalog) : {}
  const { totals, inverter, backfeed, recommendation } = proposalFigures(form, setup, site)
  const [costsHere, setCostsHere] = useCostsShown()
  const costsShown = page?.costsShown ?? costsHere
  // The dealer's own setting hides them for good.
  const hideCosts = defaults.hideCosts || !costsShown

  /** Checks and saves. Answers whether it was saved. */
  async function save() {
    const found = proposalErrors(form, catalog)
    setTried(true)
    // A problem can't be fixed while it's out of sight.
    if (found.perWatt || found.lumpSum) setCommissionShown(true)
    if (Object.keys(found).length) return false
    const done = await send(async () => {
      saved.current = await onSave(proposalFromForm(form, inverter))
    })
    if (done && page) {
      // It stays open, now with nothing to save. The note was added to the ones before it.
      setStart({ ...form, note: '' })
      setForm((now) => ({ ...now, note: now.note === form.note ? '' : now.note }))
      setTried(false)
      reset()
    }
    return done
  }

  function openSaved(proposal: Proposal, notice: string, part = '') {
    unsaved.allowLeaving()
    void navigate(proposalPath(proposal) + part, { state: { notice } })
  }

  async function submit() {
    if (!(await save()) || page) return
    openSaved(saved.current!, `Proposal ${saved.current!.proposalNumber} saved.`)
  }

  /** Like the live portal's button: saves the proposal and makes its plans in one go. */
  async function generate() {
    setGenerating(true)
    const isSaved = (page && !dirty) || (await save())
    if (!isSaved) {
      setGenerating(false)
      // Once the errors are drawn.
      setTimeout(() => goToFirstError(root.current!.querySelector('form')!))
      return
    }
    if (editing) {
      // The page says how it went.
      await onGenerate(editing.proposal.proposalNumber)
      setGenerating(false)
      return
    }
    const proposal = saved.current!
    try {
      await onGenerate(proposal.proposalNumber)
      openSaved(proposal, 'Proposal saved and plans generated.', `#${proposalAnchor('plans')}`)
    } catch {
      openSaved(proposal, "Proposal saved, but its plans couldn't be generated. Try again from here.")
    }
  }

  /** Puts everything back the way it was, like Cancel on the account page. */
  function cancel() {
    setForm(start)
    setTried(false)
    reset()
  }

  const askToGenerate = () => (typeLocked ? setConfirming(true) : void generate())
  useImperativeHandle(page?.ref, () => ({
    whenSaved: (run) => (dirty ? setWaiting(() => run) : run()),
    generatePlans: askToGenerate,
  }))
  const goOn = () => {
    setWaiting(null)
    waiting?.()
  }

  const build = buildFromForm(form, totals, inverter, catalog, site)
  useShowInProposalMenu({
    entries: [
      { id: 'system', fill: totals.panels ? 'full' : 'empty' },
      ...itemLists.map((id) => ({ id, count: build.items[id].length })),
      { id: 'price' },
      { id: 'warranty' },
      { id: 'display' },
      { id: 'notes' },
      { id: 'plans', count: editing?.plans.length ?? 0 },
      { id: 'documents' },
      { id: 'checklist' },
    ],
  })

  // The same list as once it's saved, with what needs a saved proposal switched off.
  const onceSaved = (label: string) => ({
    label,
    onSelect: () => {},
    disabled: true,
    description: 'Save the proposal first',
  })
  const moreButton = (
    <ActionsMenu
      label="More"
      fullLabel="More actions"
      size="small"
      actions={[
        ...(onDesignRequest
          ? [{ label: 'Design Request', onSelect: () => setRequesting('design' as const) }]
          : []),
        ...(onSurveyRequest
          ? [{ label: 'Request Site Survey', onSelect: () => setRequesting('survey' as const) }]
          : []),
        onceSaved('Copy Proposal'),
        onceSaved('Cancel Proposal'),
        onceSaved('View History'),
        ...['View Design Guidelines', 'View Financing Matrix'].map((label) => ({
          label,
          onSelect: () => show(label),
        })),
        ...(backTo ? [{ label: 'Back to Account', onSelect: () => void navigate(backTo) }] : []),
      ]}
    />
  )

  const warranty = (label: string, field: 'roofWarranty' | 'workmanshipWarranty', years: number) => (
    <SelectField
      label={label}
      options={warrantyTypes}
      value={form[field]}
      onChange={(value) => set({ [field]: value as WarrantyType })}
      helperText={`${years} years`}
    />
  )
  // As on the account page: only once something is changed.
  const bar = (dirty || sending !== 'ready' || (generating && isNew)) && (
    <FormActions
      formId={formId}
      tone="changes"
      primaryLabel={sending === 'failed' ? 'Try Again' : editing ? 'Save Changes' : 'Save Proposal'}
      busy={sending === 'sending' || generating}
      error={
        sending === 'failed' ? "Couldn't save the proposal. Check your connection and try again." : undefined
      }
      cancelLabel="Cancel"
      onCancel={cancel}
    />
  )

  return (
    <Box
      ref={root}
      sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, lg: 3 }, minWidth: 0, flexGrow: 1 }}
    >
      <ProposalHeader
        title={form.proposalName || editing?.proposal.proposalName || 'New Proposal'}
        onEditName={() => setNaming(true)}
        kind={form.kind}
        onEditType={typeLocked ? undefined : () => setPickingType(true)}
        typeNote="The type can't be changed once plans are generated."
        status={editing?.proposal.status ?? 'Not Saved'}
        account={account}
        site={site}
        lastModified={editing?.proposal.lastModified}
        actions={page ? page.actions : moreButton}
      />
      <BuildPanel
        build={build}
        designStatus={editing?.proposal.designStatus}
        design={{ image: form.designImage, location: form.designLocation }}
        fileName={editing?.proposal.proposalNumber ?? site.siteNumber}
        designChanges={{
          address: site.address,
          onImage: (designImage) => set({ designImage }),
          onLocation: (designLocation) => set({ designLocation }),
        }}
        onDesignRequest={page ? page.onDesignRequest : onDesignRequest && (() => setRequesting('design'))}
        costs={
          defaults.hideCosts ? undefined : { shown: costsShown, onShow: page?.onShowCosts ?? setCostsHere }
        }
        generate={{
          onGenerate: askToGenerate,
          busy: generating,
          disabledReason: hasEquipment(build) ? undefined : 'Add equipment first.',
          note: typeLocked
            ? 'Replaces the current plans.'
            : dirty || !page
              ? 'Saves the proposal first.'
              : undefined,
        }}
      />
      {page?.nextStep}
      <FormPage
        id={formId}
        fullWidth
        showTitle={false}
        title={editing ? 'Proposal' : 'New Proposal'}
        onSubmit={() => void submit()}
        actions={barSlot ? undefined : bar}
      >
        {typeLocked && !samePrices(form, start) && (
          <Alert severity="info">
            Changing the equipment, price or warranty clears the current plans, because their prices no longer
            match. Generate them again after.
          </Alert>
        )}
        {form.kind === 'service' && (
          <ProposalSection title="Service">
            <RadioCards
              label="Who is the service for?"
              name="customer"
              required
              options={customers}
              value={form.customer}
              onChange={(value) => set({ customer: value as ProposalForm['customer'] })}
              error={errors.customer}
            />
          </ProposalSection>
        )}

        <SystemSection
          form={form}
          onChange={setForm}
          errors={errors}
          choices={choices}
          catalog={catalog}
          inverter={inverter}
          startAssembly={defaults.useForNew ? defaults.assembly : ''}
          startInstallType={details.installType}
          recommendation={recommendation}
          hideCosts={hideCosts}
        />

        {itemLists.map((list) => (
          <ItemsSection
            key={list}
            list={list}
            items={catalog[list]}
            picked={form[list]}
            onChange={(picked) => set({ [list]: picked })}
            onPick={() => setPicking(list)}
            errors={errors.items}
            hideCosts={hideCosts}
            tools={
              list === 'mainService' && (
                <PowerOutputButton
                  output={backfeed.output}
                  max={backfeed.max}
                  onClick={() => setCheckingPanel(true)}
                />
              )
            }
          />
        ))}

        <PriceSection
          form={form}
          onChange={set}
          errors={errors}
          catalog={catalog}
          totals={totals}
          hideCosts={hideCosts}
          commissionShown={commissionShown}
          onShowCommission={setCommissionShown}
          onPriceAdjustment={() => show('Request Price Adjustment')}
        />

        <ProposalSection part="warranty" title="Warranty">
          <Typography variant="h3">Equipment Warranty</Typography>
          <EquipmentWarrantyFields form={form} onChange={set} catalog={catalog} />
          <Typography variant="h3">Installer Warranty</Typography>
          <FieldGrid>
            {warranty('Roof Penetration', 'roofWarranty', warrantyYears.roof)}
            {warranty('Workmanship', 'workmanshipWarranty', warrantyYears.workmanship)}
            <SelectField
              label="Racking"
              options={warrantyTypes.slice(0, 1)}
              value="Standard"
              onChange={() => {}}
              disabled
              helperText={`${warrantyYears.racking} years`}
            />
          </FieldGrid>
        </ProposalSection>

        <ProposalSection part="display" title="Display in Proposal">
          <CheckboxGroup
            label="What the customer sees"
            options={proposalParts.map((p) => ({ value: p.id, label: p.label }))}
            value={form.show}
            onChange={(parts) => set({ show: parts as ProposalPart[] })}
            helperText="Starts from your choices in Settings."
          />
        </ProposalSection>

        <ProposalSection part="notes" title="Notes">
          {editing?.content.note && (
            <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
              {editing.content.note}
            </Typography>
          )}
          <TextField
            label="Internal Note"
            required={false}
            multiline
            minRows={3}
            value={form.note}
            onChange={(event) => set({ note: event.target.value })}
            helperText={
              editing?.content.note
                ? "The customer doesn't see this. It's added to the notes above."
                : "The customer doesn't see this."
            }
            slotProps={{ htmlInput: { maxLength: proposalLimits.note } }}
          />
        </ProposalSection>

        {page?.plans ?? (
          <PlansLater>
            No plans yet. {hasEquipment(build) ? 'Generate them' : 'Add equipment, then generate them'} to
            compare the ways to pay, with a company and plan of your choice in each.
          </PlansLater>
        )}
        <OrderLater />
      </FormPage>
      {barSlot && bar && createPortal(bar, barSlot)}
      {/* Outside the form: a form inside another would send both. */}
      {picking && (
        <CatalogDialog
          list={picking}
          items={catalog[picking]}
          picked={form[picking]}
          hideCosts={hideCosts}
          onSave={(picked) => {
            set({ [picking]: picked })
            setPicking(null)
          }}
          onClose={() => setPicking(null)}
        />
      )}
      {checkingPanel && (
        <BackfeedDialog
          panel={backfeed.panel}
          work={backfeed.work}
          powerOutput={backfeed.output}
          onSave={(mainServicePanel) => {
            set({ mainServicePanel })
            setCheckingPanel(false)
          }}
          onClose={() => setCheckingPanel(false)}
        />
      )}
      {naming && (
        <ProposalNameDialog
          name={form.proposalName}
          onSave={(proposalName) => {
            set({ proposalName })
            setNaming(false)
          }}
          onClose={() => setNaming(false)}
        />
      )}
      {requesting === 'design' && onDesignRequest && (
        <DesignRequestDialog
          customer={account.name}
          site={site}
          onSubmit={async (request) => {
            await onDesignRequest(request)
            setRequesting(null)
            setRequested('Design')
          }}
          onClose={() => setRequesting(null)}
        />
      )}
      {requesting === 'survey' && onSurveyRequest && (
        <SurveyRequestDialog
          customer={account.name}
          site={site}
          onSubmit={async (request) => {
            await onSurveyRequest(request)
            setRequesting(null)
            setRequested('Site survey')
          }}
          onClose={() => setRequesting(null)}
        />
      )}
      <Snackbar
        open={Boolean(requested)}
        autoHideDuration={4000}
        onClose={() => setRequested('')}
        message={`${requested} request sent for ${site.address.split(',')[0]}.`}
      />
      {pickingType && (
        <ProposalTypeDialog
          title="Change Type"
          current={form.kind}
          onPick={(kind) => {
            set({ kind })
            setPickingType(false)
          }}
          onClose={() => setPickingType(false)}
        />
      )}
      {confirming && (
        <ConfirmDialog
          title="Generate the plans again?"
          confirmLabel="Generate Plans"
          failedMessage="Couldn't generate the plans. Check your connection and try again."
          // The window closes at once: a field that needs fixing is behind it.
          onConfirm={async () => void generate()}
          onClose={() => setConfirming(false)}
        >
          <Typography>
            {dirty ? 'This saves your changes and replaces' : 'This replaces'} the current plans with your
            default ones.
          </Typography>
        </ConfirmDialog>
      )}
      {unsaved.dialog}
      <UnsavedChangesDialog
        open={waiting !== null}
        saving={sending === 'sending'}
        onKeepEditing={() => setWaiting(null)}
        onDiscard={() => {
          cancel()
          goOn()
        }}
        onSave={() =>
          void save().then((done) => {
            if (done) return goOn()
            setWaiting(null)
            // Once the errors are drawn.
            setTimeout(() => goToFirstError(root.current!.querySelector('form')!))
          })
        }
      />
      {notice}
    </Box>
  )
}
