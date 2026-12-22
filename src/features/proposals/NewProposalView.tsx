import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import type { SystemSettingsAnswer } from '../../api/settings'
import type {
  DealerInfo,
  NewProposal,
  ProjectDetails,
  Proposal,
  ProposalCatalog,
  ProposalPart,
  SavedProposal,
  Site,
  WarrantyType,
} from '../../api/types'
import { ListRow, RowList, useNotYetBuilt } from '../../components/data'
import {
  CheckboxGroup,
  ConditionalField,
  FieldGrid,
  FormActions,
  FormPage,
  FormSection,
  RadioCards,
  SelectField,
  TextField,
  useFormSending,
  useUnsavedChanges,
} from '../../components/form'
import { formatCurrency, formatNumber } from '../../lib/format'
import { proposalPath } from '../../lib/paths'
import { proposalParts } from '../settings/proposalParts'
import { CatalogDialog } from './CatalogDialog'
import { ItemsSection } from './ItemsSection'
import {
  formFromProposal,
  itemLists,
  proposalErrors,
  proposalFromForm,
  proposalLimits,
  startingForm,
  type ItemList,
  type ProposalForm,
} from './newProposal'
import { PriceSection } from './PriceSection'
import { ProposalSummary } from './ProposalSummary'
import { inverterFor, proposalTotals, recommendedPanels } from './proposalTotals'
import { SystemSection } from './SystemSection'

const kinds = [
  { value: 'solar', label: 'Solar', description: 'A new solar system' },
  { value: 'addOn', label: 'Add-On', description: 'Battery only, or changes to an existing system' },
  { value: 'service', label: 'Service', description: 'Work on an existing system' },
]
const customers = [
  { value: 'existing', label: 'Existing Solar Topps Customer' },
  { value: 'new', label: 'New Customer', description: "Solar Topps didn't install their system" },
]
const listTitles: Record<ItemList, string> = {
  batteries: 'Battery',
  adders: 'Adders',
  mainService: 'Main Service',
}
const warrantyTypes: { value: WarrantyType; label: string }[] = [
  { value: 'Standard', label: 'Standard' },
  { value: 'Extended', label: 'Extended' },
]

/** What a new proposal starts from. */
export interface ProposalSetup {
  catalog: ProposalCatalog
  system: SystemSettingsAnswer
  dealer: DealerInfo
  details: ProjectDetails
}

export interface NewProposalViewProps {
  customer: string
  site: Site
  setup: ProposalSetup
  /** The proposal being changed. Left out for a new one. */
  editing?: SavedProposal
  /** Where Cancel goes. Save opens the proposal's page. */
  backTo: string
  /** Saves the proposal and returns it. The page stays open with an error if this fails. */
  onSave: (proposal: NewProposal) => Promise<Proposal>
}

/**
 * The form for a new proposal for one site, or for changing one. The same 13 parts as the live portal's builder, as one page on the form
 * standard with the totals in view. Nothing changes until Save. Leaving with unsaved edits asks first.
 */
export function NewProposalView({ customer, site, setup, editing, backTo, onSave }: NewProposalViewProps) {
  const { catalog, system, dealer, details } = setup
  const { choices } = system
  const kind = site.type === 'Commercial' ? 'commercial' : 'residential'
  const defaults = system.saved.own[kind]

  // What the page opened with, so a refresh in the background doesn't undo typing.
  const [start] = useState(() =>
    editing
      ? formFromProposal(editing.content)
      : startingForm(defaults, catalog, dealer.showInProposal[kind]),
  )
  const [form, setForm] = useState(start)
  const [tried, setTried] = useState(false)
  const [picking, setPicking] = useState<ItemList | null>(null)
  const [costsHidden, setCostsHidden] = useState(false)
  const [commissionShown, setCommissionShown] = useState(false)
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
  const errors = tried ? proposalErrors(form) : {}
  const totals = proposalTotals(form, catalog)
  const inverter = inverterFor(form, choices.inverters[form.inverterMaker] ?? [], catalog, totals.kw)
  // Settings → System can hide costs for good. Otherwise it's a switch on this page.
  const hideCosts = defaults.hideCosts || costsHidden

  const wantedOffset = details.desiredOffset ?? 100
  const panels = recommendedPanels(form, catalog, site.usageKwh, wantedOffset)
  const panelKw = (panels ?? 0) * ((catalog.panelWatts[form.panelModel] ?? 0) / 1000)

  /** Checks and saves. Answers whether it was saved. */
  async function save() {
    const found = proposalErrors(form)
    setTried(true)
    // A problem can't be fixed while it's out of sight.
    if (found.perWatt || found.lumpSum) setCommissionShown(true)
    if (Object.keys(found).length) return false
    return send(async () => {
      saved.current = await onSave(proposalFromForm(form, inverter))
    })
  }

  async function submit() {
    if (!(await save())) return
    const proposal = saved.current!
    unsaved.allowLeaving()
    void navigate(proposalPath(proposal), {
      replace: Boolean(editing),
      state: { notice: `Proposal ${proposal.proposalNumber} saved.` },
    })
  }

  const warranty = (label: string, field: 'roofWarranty' | 'workmanshipWarranty') => (
    <SelectField
      label={label}
      options={warrantyTypes}
      value={form[field]}
      onChange={(value) => set({ [field]: value as WarrantyType })}
      helperText="10 years"
    />
  )
  const equipmentWarranties: [string, number][] = [
    ...(form.arrays.length
      ? ([
          ['Panel', 25],
          ['Inverter', 10],
        ] as [string, number][])
      : []),
    ...(Object.keys(form.batteries).length ? ([['Battery', 10]] as [string, number][]) : []),
  ]

  return (
    <Box ref={root}>
      <FormPage
        overline={editing ? `Proposal ${editing.proposal.proposalNumber}` : `Site ${site.siteNumber}`}
        title={editing ? 'Edit Proposal' : 'Add Proposal'}
        description={`${customer} · ${site.type} · ${site.address}`}
        onSubmit={() => void submit()}
        actions={
          <FormActions
            primaryLabel={sending === 'failed' ? 'Try again' : 'Save proposal'}
            busy={sending === 'sending'}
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
            Saving clears the current plans, because their prices no longer match. Generate them again after.
          </Alert>
        )}
        <ProposalSummary
          figures={[
            ['Usage', `${formatNumber(site.usageKwh)} kWh`],
            ['Panels', formatNumber(totals.panels)],
            ['System size', `${formatNumber(totals.kw)} kW`],
            ['Production', `${formatNumber(totals.kwh)} kWh`],
            ['Offset', site.usageKwh ? `${Math.round((totals.kwh / site.usageKwh) * 100)}%` : '--'],
            ...(hideCosts
              ? []
              : ([['Equipment cost', formatCurrency(totals.baseCost)]] as [string, string][])),
          ]}
        />

        <FormSection title="Proposal">
          <FieldGrid columns={2}>
            <TextField
              label="Proposal Name"
              span="full"
              value={form.proposalName}
              onChange={(event) => set({ proposalName: event.target.value })}
              slotProps={{ htmlInput: { maxLength: proposalLimits.proposalName } }}
            />
            <RadioCards
              label="Proposal Type"
              name="kind"
              required
              options={kinds}
              value={form.kind}
              onChange={(value) => set({ kind: value as ProposalForm['kind'] })}
              helperText="This can't be changed back once plans are generated."
            />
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
          </FieldGrid>
          {!defaults.hideCosts && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => setCostsHidden(!costsHidden)}
              sx={{ alignSelf: 'flex-start' }}
            >
              {costsHidden ? 'Show costs' : 'Hide costs'}
            </Button>
          )}
        </FormSection>

        <SystemSection
          form={form}
          onChange={setForm}
          errors={errors}
          choices={choices}
          catalog={catalog}
          inverter={inverter}
          startAssembly={defaults.useForNew ? defaults.assembly : ''}
          startInstallType={details.installType}
          recommendation={
            panels
              ? `About ${panels} panels (${formatNumber(panelKw)} kW) would cover ${wantedOffset}% of this site's yearly usage.`
              : undefined
          }
          hideCosts={hideCosts}
        />

        {itemLists.map((list) => (
          <ItemsSection
            key={list}
            title={listTitles[list]}
            items={catalog[list]}
            picked={form[list]}
            onChange={(picked) => set({ [list]: picked })}
            onPick={() => setPicking(list)}
            errors={errors.items}
            hideCosts={hideCosts}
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

        <FormSection title="Display in Proposal">
          <CheckboxGroup
            label="What the customer sees"
            options={proposalParts.map((p) => ({ value: p.id, label: p.label }))}
            value={form.show}
            onChange={(parts) => set({ show: parts as ProposalPart[] })}
            helperText="Starts from your choices in Settings."
          />
        </FormSection>

        <FormSection title="Warranty">
          {equipmentWarranties.length ? (
            <RowList label="Equipment Warranty" showLabel>
              {equipmentWarranties.map(([part, years]) => (
                <ListRow key={part} dense detail={part} end={`Manufacturer Warranty, ${years} years`} />
              ))}
            </RowList>
          ) : (
            <Typography color="textSecondary">
              Equipment warranties show here once there is equipment.
            </Typography>
          )}
          <FieldGrid>
            {warranty('Roof Penetration', 'roofWarranty')}
            {warranty('Workmanship', 'workmanshipWarranty')}
            <SelectField
              label="Racking"
              options={warrantyTypes.slice(0, 1)}
              value="Standard"
              onChange={() => {}}
              disabled
              helperText="25 years"
            />
          </FieldGrid>
        </FormSection>

        <FormSection title="Notes" optional>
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
        </FormSection>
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
      {unsaved.dialog}
      {notice}
    </Box>
  )
}
