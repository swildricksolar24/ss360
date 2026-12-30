import Alert from '@mui/material/Alert'
import { useState } from 'react'
import type { NewProposal, SavedProposal, Site } from '../../api/types'
import { FormDialog, FormSection, TextField, useFormSending } from '../../components/form'
import { CatalogDialog } from './CatalogDialog'
import { CommissionDialog } from './CommissionDialog'
import {
  formFromProposal,
  hasSystem,
  itemLists,
  listTitles,
  nextId,
  proposalErrors,
  proposalFromForm,
  proposalLimits,
  withNewArray,
  type ItemList,
  type ProposalErrors,
  type ProposalForm,
  systemTitle,
} from './newProposal'
import { PriceSection, type PriceGroup } from './PriceSection'
import { defaultsFor, proposalFigures, type ProposalSetup } from './proposalFigures'
import { SystemSection } from './SystemSection'
import { WarrantyList } from './WarrantyList'

/** What one card's options open. Adding starts with an empty row. */
export type EditPart =
  | 'name'
  | 'system'
  | 'addArray'
  | ItemList
  | 'commission'
  | PriceGroup
  | 'addAllowance'
  | 'equipmentWarranty'
  | 'warranty'

const isList = (part: EditPart): part is ItemList => (itemLists as readonly string[]).includes(part)
const titles: Record<EditPart, string> = {
  name: 'Proposal Name',
  system: systemTitle,
  addArray: systemTitle,
  ...listTitles,
  commission: 'Commission',
  allowances: 'Allowances',
  addAllowance: 'Allowances',
  payment: 'Payment and Discounts',
  equipmentWarranty: 'Equipment Warranty',
  warranty: 'Installer Warranty',
}
/** The problems that can be fixed in each window. */
const checks: Partial<Record<EditPart, (keyof ProposalErrors)[]>> = {
  system: ['panelMaker', 'inverterMaker', 'arrays'],
  addArray: ['panelMaker', 'inverterMaker', 'arrays'],
  allowances: ['allowances'],
  addAllowance: ['allowances'],
  payment: ['downPayment', 'consultantDiscount', 'dealerDiscount'],
}

export interface ProposalPartDialogProps {
  part: EditPart
  /** Lists only the items already on the proposal, to change how many or take them off. */
  addedOnly?: boolean
  saved: SavedProposal
  site: Site
  setup: ProposalSetup
  hideCosts: boolean
  /** Saves the proposal with this part changed. The window stays open with an error if this fails. */
  onSave: (content: NewProposal) => Promise<unknown>
  /** For the commission's window, which can show or hide the costs. */
  costs: { shown: boolean; onShow: (shown: boolean) => void }
  onClose: () => void
}

/** Changes one card of a saved proposal, with the same fields as the proposal form. */
export function ProposalPartDialog(props: ProposalPartDialogProps) {
  const { part, saved, site, setup, onSave, onClose } = props
  const { catalog, system, details } = setup
  const defaults = defaultsFor(site, setup)
  // Settings → System can hide costs for good.
  const hideCosts = props.hideCosts || defaults.hideCosts
  const array = {
    assembly: defaults.useForNew ? defaults.assembly : '',
    installType: details.installType,
  }
  const [start] = useState(() => {
    const form = formFromProposal(saved.content)
    if (part === 'addArray') return withNewArray(form, system.choices, array)
    if (part === 'addAllowance')
      return {
        ...form,
        allowances: [...form.allowances, { id: nextId(form.allowances), type: '', amount: '' }],
      }
    return form
  })
  const [form, setForm] = useState(start)
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()

  const found = proposalErrors(form, catalog)
  const wrong = checks[part]?.some((key) => found[key]) ?? false
  const errors = tried ? found : {}
  const { totals, inverter, recommendation } = proposalFigures(form, setup, site)
  const set = (update: Partial<ProposalForm>) => setForm((f) => ({ ...f, ...update }))
  const save = (next: ProposalForm) =>
    send(async () => {
      await onSave(
        part === 'name'
          ? { ...saved.content, proposalName: next.proposalName.trim() }
          : proposalFromForm(next, proposalFigures(next, setup, site).inverter),
      )
    })
  // The name isn't in the prices, so the plans stay.
  const plansGo = part !== 'name' && saved.plans.length > 0 && (
    <Alert severity="info">
      A change here clears the current plans, because their prices no longer match. Generate them again after.
    </Alert>
  )

  if (isList(part))
    return (
      <CatalogDialog
        list={part}
        items={catalog[part].filter((item) => !props.addedOnly || item.id in start[part])}
        picked={form[part]}
        hideCosts={hideCosts}
        state={state}
        onSave={(picked) => void save({ ...form, [part]: picked })}
        onClose={onClose}
      >
        {plansGo}
      </CatalogDialog>
    )

  if (part === 'commission')
    return (
      <CommissionDialog
        value={start}
        totals={totals}
        hasSystem={hasSystem(start.kind)}
        costs={defaults.hideCosts ? undefined : props.costs}
        note={plansGo}
        // Not `send`: the window says itself how the saving goes.
        onSave={(commission) => onSave(proposalFromForm({ ...form, ...commission }, inverter))}
        onClose={onClose}
      />
    )

  const price = (only: PriceGroup) => (
    <PriceSection
      only={only}
      form={form}
      onChange={set}
      errors={errors}
      catalog={catalog}
      totals={totals}
      hideCosts={hideCosts}
    />
  )

  return (
    <FormDialog
      title={titles[part]}
      description={`Proposal ${saved.proposal.proposalNumber}`}
      submitLabel="Save"
      size={part === 'system' || part === 'addArray' ? 'md' : 'sm'}
      dirty={JSON.stringify(form) !== JSON.stringify(start)}
      state={state}
      failedMessage="Couldn't save the proposal. Check your connection and try again."
      onClose={onClose}
      onSubmit={() => {
        setTried(true)
        if (!wrong) void save(form)
      }}
    >
      {plansGo}
      {part === 'name' && (
        <FormSection title="Name" headingLevel={3}>
          <TextField
            label="Proposal Name"
            value={form.proposalName}
            onChange={(event) => set({ proposalName: event.target.value })}
            slotProps={{ htmlInput: { maxLength: proposalLimits.proposalName } }}
          />
        </FormSection>
      )}
      {(part === 'system' || part === 'addArray') && (
        <SystemSection
          form={form}
          onChange={setForm}
          errors={errors}
          choices={system.choices}
          catalog={catalog}
          inverter={inverter}
          startAssembly={array.assembly}
          startInstallType={array.installType}
          recommendation={recommendation}
          hideCosts={hideCosts}
          headingLevel={3}
        />
      )}
      {(part === 'allowances' || part === 'addAllowance') && price('allowances')}
      {part === 'payment' && price('payment')}
      {part === 'equipmentWarranty' && (
        <FormSection title="Warranty" headingLevel={3}>
          <WarrantyList
            only="equipment"
            warranties={totals.warranties}
            form={form}
            onChange={set}
            hideCosts={hideCosts}
          />
        </FormSection>
      )}
      {part === 'warranty' && (
        <FormSection title="Warranty" headingLevel={3}>
          <WarrantyList
            only="installer"
            warranties={totals.warranties}
            form={form}
            onChange={set}
            hideCosts={hideCosts}
          />
        </FormSection>
      )}
    </FormDialog>
  )
}
