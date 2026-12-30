import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import type { NewProposal, Proposal, ProposalPart, SavedProposal, Site, WarrantyType } from '../../api/types'
import { ConfirmDialog, useNotYetBuilt } from '../../components/data'
import {
  CheckboxGroup,
  ConditionalField,
  FieldGrid,
  FormActions,
  FormPage,
  RadioCards,
  SelectField,
  TextField,
  useFormSending,
  useUnsavedChanges,
} from '../../components/form'
import { proposalPath } from '../../lib/paths'
import { proposalParts } from '../settings/proposalParts'
import { goToFirstError } from '../../components/form/firstError'
import { CatalogDialog } from './CatalogDialog'
import { ItemsSection } from './ItemsSection'
import {
  formFromProposal,
  itemLists,
  listTitles,
  proposalErrors,
  proposalFromForm,
  proposalLimits,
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
import { PowerOutput } from './PowerOutput'
import { buildFromForm, hasEquipment } from './proposalBuild'
import { ProposalHeader } from './ProposalHeader'
import { proposalKinds, type ProposalKind } from './proposalKinds'
import { proposalAnchor, useShowInProposalMenu } from './proposalMenu'
import { ProposalSection } from './ProposalSection'
import { ProposalTypeDialog } from './ProposalTypeDialog'
import { SystemSection } from './SystemSection'

const customers = [
  { value: 'existing', label: 'Existing Solar Topps Customer' },
  { value: 'new', label: 'New Customer', description: "Solar Topps didn't install their system" },
]

export interface NewProposalViewProps {
  customer: string
  site: Site
  setup: ProposalSetup
  /** The type picked for a new proposal. */
  startKind?: ProposalKind
  /** The proposal being changed. Left out for a new one. */
  editing?: SavedProposal
  /** Where Cancel goes. Save opens the proposal's page. */
  backTo: string
  /** Saves the proposal and returns it. The page stays open with an error if this fails. */
  onSave: (proposal: NewProposal) => Promise<Proposal>
  /** Generates a saved proposal's plans. */
  onGenerate: (proposalNumber: string) => Promise<unknown>
}

/**
 * The form for a new proposal for one site, or for changing one. The same 13 parts as the live portal's builder, laid out like the
 * account page: its card at the top, a menu of its parts on the left, and on the right the entire build
 * as it stands, with Design Studio and Generate Plans. Nothing changes until Save or Generate Plans. Leaving with unsaved edits asks first.
 */
export function NewProposalView({
  customer,
  site,
  setup,
  startKind = 'solar',
  editing,
  backTo,
  onSave,
  onGenerate,
}: NewProposalViewProps) {
  const { catalog, system, dealer, details } = setup
  const { choices } = system
  const kind = site.type === 'Commercial' ? 'commercial' : 'residential'
  const defaults = system.saved.own[kind]

  // What the page opened with, so a refresh in the background doesn't undo typing.
  const [start] = useState(() =>
    editing
      ? formFromProposal(editing.content)
      : { ...startingForm(defaults, catalog, dealer.showInProposal[kind]), kind: startKind },
  )
  const [form, setForm] = useState(start)
  const [tried, setTried] = useState(false)
  const [picking, setPicking] = useState<ItemList | null>(null)
  const [costsHidden, setCostsHidden] = useState(false)
  const [commissionShown, setCommissionShown] = useState(false)
  const [checkingPanel, setCheckingPanel] = useState(false)
  const [pickingType, setPickingType] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const { state: sending, send } = useFormSending()
  const { show, notice } = useNotYetBuilt()
  const navigate = useNavigate()
  const root = useRef<HTMLDivElement>(null)
  const saved = useRef<Proposal>(null)

  const dirty = JSON.stringify(form) !== JSON.stringify(start)
  const unsaved = useUnsavedChanges({ dirty, saving: sending === 'sending', save, form: root })
  // The page area keeps its scroll position between pages, so a new page starts from the top.
  useEffect(() => {
    root.current?.closest('main')?.scrollTo?.(0, 0)
  }, [])

  const set = (update: Partial<ProposalForm>) => setForm((f) => ({ ...f, ...update }))
  const errors = tried ? proposalErrors(form, catalog) : {}
  const { totals, inverter, backfeed, recommendation } = proposalFigures(form, setup, site)
  // Settings → System can hide costs for good. Otherwise it's a switch on this page.
  const hideCosts = defaults.hideCosts || costsHidden

  /** Checks and saves. Answers whether it was saved. */
  async function save() {
    const found = proposalErrors(form, catalog)
    setTried(true)
    // A problem can't be fixed while it's out of sight.
    if (found.perWatt || found.lumpSum) setCommissionShown(true)
    if (Object.keys(found).length) return false
    return send(async () => {
      saved.current = await onSave(proposalFromForm(form, inverter))
    })
  }

  function openSaved(proposal: Proposal, notice: string, part = '') {
    unsaved.allowLeaving()
    void navigate(proposalPath(proposal) + part, { replace: Boolean(editing), state: { notice } })
  }

  async function submit() {
    if (!(await save())) return
    openSaved(saved.current!, `Proposal ${saved.current!.proposalNumber} saved.`)
  }

  /** Like the live portal's button: saves the proposal and makes its plans in one go. */
  async function generate() {
    setGenerating(true)
    const isSaved = await save()
    if (!isSaved) {
      setGenerating(false)
      // Once the errors are drawn.
      setTimeout(() => goToFirstError(root.current!.querySelector('form')!))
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

  const type = proposalKinds.find((k) => k.value === form.kind)!
  const typeLocked = Boolean(editing?.plans.length)
  const build = buildFromForm(form, totals, inverter, catalog, site)
  useShowInProposalMenu({
    entries: [
      { id: 'overview' },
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

  const warranty = (label: string, field: 'roofWarranty' | 'workmanshipWarranty', years: number) => (
    <SelectField
      label={label}
      options={warrantyTypes}
      value={form[field]}
      onChange={(value) => set({ [field]: value as WarrantyType })}
      helperText={`${years} years`}
    />
  )
  return (
    <Box
      ref={root}
      sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, lg: 3 }, minWidth: 0, flexGrow: 1 }}
    >
      <ProposalHeader
        title={editing ? 'Edit Proposal' : 'Add Proposal'}
        status={editing?.proposal.status}
        detail={`${customer} · ${site.type} · ${site.address}`}
        facts={[
          ['Proposal #', editing?.proposal.proposalNumber ?? 'Not saved yet'],
          ['Type', type.label],
          ['Site #', site.siteNumber],
          ['Utility', site.utility || '--'],
        ]}
        actions={
          !defaults.hideCosts && (
            <Button variant="outlined" onClick={() => setCostsHidden(!costsHidden)}>
              {costsHidden ? 'Show Costs' : 'Hide Costs'}
            </Button>
          )
        }
      />
      <BuildPanel
        build={build}
        designStatus={editing?.proposal.designStatus}
        generate={{
          onGenerate: () => (typeLocked ? setConfirming(true) : void generate()),
          busy: generating,
          disabledReason: hasEquipment(build) ? undefined : 'Add equipment first.',
          note: 'Saves the proposal first.',
        }}
      />
      <FormPage
        fullWidth
        showTitle={false}
        title={editing ? 'Edit Proposal' : 'Add Proposal'}
        onSubmit={() => void submit()}
        actions={
          <FormActions
            primaryLabel={sending === 'failed' ? 'Try Again' : 'Save Proposal'}
            busy={sending === 'sending' || generating}
            error={
              sending === 'failed'
                ? "Couldn't save the proposal. Check your connection and try again."
                : undefined
            }
            cancelLabel="Cancel"
            onCancel={() => void navigate(backTo)}
          />
        }
      >
        {editing && editing.plans.length > 0 && (
          <Alert severity="info">
            Changing the equipment, price or warranty clears the current plans, because their prices no longer
            match. Generate them again after.
          </Alert>
        )}
        <ProposalSection part="overview" title="Overview">
          <FieldGrid columns={2}>
            <TextField
              label="Proposal Name"
              span="full"
              value={form.proposalName}
              onChange={(event) => set({ proposalName: event.target.value })}
              slotProps={{ htmlInput: { maxLength: proposalLimits.proposalName } }}
            />
          </FieldGrid>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
            <Box sx={{ flex: '1 1 240px', minWidth: 0 }}>
              <Typography variant="subtitle2" component="p">
                Proposal Type
              </Typography>
              <Typography>{type.label}</Typography>
              <Typography variant="body2" color="textSecondary">
                {typeLocked
                  ? "The type can't be changed once plans are generated."
                  : 'You can change this until you generate plans.'}
              </Typography>
            </Box>
            {!typeLocked && (
              <Button variant="outlined" onClick={() => setPickingType(true)}>
                Change Type
              </Button>
            )}
          </Box>
          <ConditionalField value={form.kind} showWhen="service">
            <RadioCards
              label="Who is the service for?"
              name="customer"
              required
              options={customers}
              value={form.customer}
              onChange={(value) => set({ customer: value as ProposalForm['customer'] })}
              error={errors.customer}
            />
          </ConditionalField>
        </ProposalSection>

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
            title={listTitles[list]}
            items={catalog[list]}
            picked={form[list]}
            onChange={(picked) => set({ [list]: picked })}
            onPick={() => setPicking(list)}
            errors={errors.items}
            hideCosts={hideCosts}
          >
            {list === 'mainService' && (
              <PowerOutput
                output={backfeed.output}
                max={backfeed.max}
                onCheck={() => setCheckingPanel(true)}
              />
            )}
          </ItemsSection>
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
          <TextField
            label="Internal Note"
            required={false}
            multiline
            minRows={3}
            value={form.note}
            onChange={(event) => set({ note: event.target.value })}
            helperText="The customer doesn't see this."
            slotProps={{ htmlInput: { maxLength: proposalLimits.note } }}
          />
        </ProposalSection>

        <PlansLater>
          {editing?.plans.length
            ? "This proposal's plans are on its page. They stay as they are unless its figures change."
            : `No plans yet. ${hasEquipment(build) ? 'Generate them' : 'Add equipment, then generate them'} to compare the ways to pay, with a company and plan of your choice in each.`}
        </PlansLater>
        <OrderLater />
      </FormPage>
      {/* Outside the form: a form inside another would send both. */}
      {picking && (
        <CatalogDialog
          title={listTitles[picking]}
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
            This saves the proposal and replaces its current plans with your default ones.
          </Typography>
        </ConfirmDialog>
      )}
      {unsaved.dialog}
      {notice}
    </Box>
  )
}
