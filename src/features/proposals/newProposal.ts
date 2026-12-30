import type {
  DesignLocation,
  CatalogItem,
  MainService,
  NewProposal,
  PanelOrientation,
  ProposalCatalog,
  ProposalDefaults,
  ProposalPart,
  SystemChoices,
  SystemLosses,
} from '../../api/types'
import { formatCurrency } from '../../lib/format'
import { parseNumber } from '../../lib/parseNumber'

/** How many of each catalog item, by its id, as typed. */
export type Quantities = Record<string, string>
export const itemLists = ['batteries', 'adders', 'mainService'] as const
export type ItemList = (typeof itemLists)[number]
/** The first part of a proposal: panels, inverter and arrays. */
export const systemTitle = 'Panels + Inverters'
/** What the menu and pages call the allowances, down payment, discounts and rebate. */
export const priceTitle = 'Allowances + Rebates'
export const listTitles: Record<ItemList, string> = {
  batteries: 'Battery',
  adders: 'Adders',
  mainService: 'Main Service',
}
/** The button that opens a catalog, before anything is picked from it. */
export const listAdd: Record<ItemList, string> = {
  batteries: 'Add Battery',
  adders: 'Add Adder',
  mainService: 'Add Main Service',
}
/** What an item's `detail` is, as the live portal calls it. */
export const listDetail: Record<ItemList, string> = { batteries: 'Mfr.', adders: 'UOM', mainService: 'Type' }

export interface ArrayRow {
  id: number
  assembly: string
  installType: string
  azimuth: string
  pitch: string
  qty: string
  orientation: PanelOrientation
  /** Left out for the standard ones. */
  losses?: SystemLosses
}
export interface AllowanceRow {
  id: number
  type: string
  amount: string
}
export const amounts = ['perWatt', 'lumpSum', 'downPayment', 'consultantDiscount', 'dealerDiscount'] as const
export type Amount = (typeof amounts)[number]

export interface ProposalForm extends Record<ItemList, Quantities>, Record<Amount, string> {
  proposalName: string
  kind: NewProposal['kind']
  /** Service proposals only: whether Solar Topps installed the system. */
  customer: '' | 'existing' | 'new'
  panelMaker: string
  panelModel: string
  inverterMaker: string
  inverterModel: string
  autoInverter: boolean
  arrays: ArrayRow[]
  /** The main panel's ratings for this proposal. Null for the site's own. */
  mainServicePanel: MainService | null
  allowances: AllowanceRow[]
  rebateCode: string
  show: ProposalPart[]
  /** Years by battery id, 'roof' or 'workmanship'. A battery taken off the proposal is left out when saving. */
  extendedWarranties: Record<string, number>
  designImage: string | null
  designLocation: DesignLocation | null
}

/** An add-on goes with a system that is already there, so it has no panels or inverter of its own. */
export const hasSystem = (kind: ProposalForm['kind']) => kind !== 'addOn'
/** The form without what its type doesn't have. The arrays come back if the type is changed back. */
export const formInUse = (form: ProposalForm): ProposalForm =>
  hasSystem(form.kind) || !form.arrays.length ? form : { ...form, arrays: [] }

export const proposalLimits = { proposalName: 250 }

export function startingForm(
  defaults: ProposalDefaults,
  catalog: ProposalCatalog,
  show: ProposalPart[],
): ProposalForm {
  const on = defaults.useForNew
  return {
    proposalName: '',
    kind: 'solar',
    customer: '',
    panelMaker: on ? defaults.panelMaker : '',
    panelModel: on ? defaults.panelModel : '',
    inverterMaker: on ? defaults.inverterMaker : '',
    inverterModel: on ? defaults.inverterModel : '',
    autoInverter: true,
    arrays: [],
    batteries: {},
    adders: Object.fromEntries(catalog.startingAdders.map((id) => [id, '1'])),
    mainService: {},
    mainServicePanel: null,
    perWatt: '',
    lumpSum: '',
    downPayment: '',
    consultantDiscount: '',
    dealerDiscount: '',
    allowances: [],
    rebateCode: '',
    show,
    extendedWarranties: {},
    designImage: null,
    designLocation: null,
  }
}

const typedAmount = (n: number | null) => (n === null ? '' : String(n))
const typedQuantities = (items: NewProposal['adders']): Quantities =>
  Object.fromEntries(items.map((i) => [i.id, String(i.qty)]))

/** A saved proposal's answers, as the form holds them. */
export const formFromProposal = (p: NewProposal): ProposalForm => ({
  proposalName: p.proposalName,
  kind: p.kind,
  customer: p.existingCustomer === null ? '' : p.existingCustomer ? 'existing' : 'new',
  panelMaker: p.panelMaker,
  panelModel: p.panelModel,
  inverterMaker: p.inverterMaker,
  inverterModel: p.inverterModel,
  autoInverter: p.autoInverter,
  arrays: p.arrays.map((row, i) => ({
    id: i + 1,
    assembly: row.assembly,
    installType: row.installType,
    azimuth: String(row.azimuth),
    pitch: String(row.pitch),
    qty: String(row.qty),
    orientation: row.orientation ?? 'Portrait',
    losses: row.losses,
  })),
  batteries: typedQuantities(p.batteries),
  adders: typedQuantities(p.adders),
  mainService: typedQuantities(p.mainService),
  mainServicePanel: p.mainServicePanel ?? null,
  perWatt: typedAmount(p.commissionPerWatt),
  lumpSum: typedAmount(p.commissionLumpSum),
  downPayment: typedAmount(p.downPayment),
  consultantDiscount: typedAmount(p.consultantDiscount),
  dealerDiscount: typedAmount(p.dealerDiscount),
  allowances: p.allowances.map((a, i) => ({ id: i + 1, type: a.type, amount: String(a.amount) })),
  rebateCode: p.rebateCode ?? '',
  show: p.show,
  extendedWarranties: p.extendedWarranties,
  designImage: p.designImage ?? null,
  designLocation: p.designLocation ?? null,
})

/** Not in the plans' prices, so changing these keeps the plans. */
const unpriced = {
  proposalName: '',
  show: [],
  mainServicePanel: null,
  designImage: null,
  designLocation: null,
}
/** Turned panels cost the same. */
const turnedAlike = (arrays: ArrayRow[]) =>
  arrays.map((row) => ({ ...row, orientation: 'Portrait' as const }))
export const samePrices = (a: ProposalForm, b: ProposalForm) =>
  sameForm(
    { ...a, ...unpriced, arrays: turnedAlike(a.arrays) },
    { ...b, ...unpriced, arrays: turnedAlike(b.arrays) },
  )

/** Whether two forms have the same answers. A picture is long, so it isn't read through each time. */
export const sameForm = (a: ProposalForm, b: ProposalForm) =>
  a.designImage === b.designImage &&
  JSON.stringify({ ...a, designImage: null }) === JSON.stringify({ ...b, designImage: null })

/** The assemblies for a pair of manufacturers. */
export const assembliesFor = (choices: SystemChoices, form: ProposalForm) =>
  choices.assemblies
    .filter((a) => a.panelMaker === form.panelMaker && a.inverterMaker === form.inverterMaker)
    .map((a) => a.name)

/** Models and assemblies belong to a manufacturer, so a new one starts on its first of each. */
export function changeMaker(
  form: ProposalForm,
  maker: Partial<Pick<ProposalForm, 'panelMaker' | 'inverterMaker'>>,
  choices: SystemChoices,
): ProposalForm {
  const next = { ...form, ...maker }
  if (maker.panelMaker) next.panelModel = choices.panels[maker.panelMaker]?.[0] ?? ''
  if (maker.inverterMaker) next.inverterModel = choices.inverters[maker.inverterMaker]?.[0] ?? ''
  const [assembly = ''] = assembliesFor(choices, next)
  return { ...next, arrays: next.arrays.map((row) => ({ ...row, assembly })) }
}

export const nextId = (rows: { id: number }[]) => Math.max(0, ...rows.map((r) => r.id)) + 1

/** Picked items with how many of each, in the catalog's order. */
export const pickedItems = (items: CatalogItem[], picked: Quantities) =>
  items.filter((i) => i.id in picked).map((item) => ({ item, qty: Number(picked[item.id]) }))

/** With one more array, starting like the last one. */
export function withNewArray(
  form: ProposalForm,
  choices: SystemChoices,
  start: { assembly: string; installType: string },
): ProposalForm {
  const { arrays } = form
  const assemblies = assembliesFor(choices, form)
  const row: ArrayRow = {
    id: nextId(arrays),
    assembly:
      arrays.at(-1)?.assembly ??
      (assemblies.includes(start.assembly) ? start.assembly : (assemblies[0] ?? '')),
    installType: arrays.at(-1)?.installType ?? start.installType,
    azimuth: '270',
    pitch: '20',
    qty: '',
    orientation: arrays.at(-1)?.orientation ?? 'Portrait',
  }
  return { ...form, arrays: [...arrays, row] }
}
/** With a copy of an array right after it. */
export const withArrayCopy = (form: ProposalForm, index: number): ProposalForm => ({
  ...form,
  arrays: form.arrays.toSpliced(index + 1, 0, { ...form.arrays[index], id: nextId(form.arrays) }),
})

export type RowErrors = Partial<Record<keyof ArrayRow, string>>
export interface ProposalErrors extends Partial<Record<Amount, string>> {
  customer?: string
  panelMaker?: string
  inverterMaker?: string
  arrays?: Record<number, RowErrors>
  allowances?: Record<number, { type?: string; amount?: string }>
  /** By catalog item. */
  items?: Record<string, string>
}

const clean = <T extends object>(errors: T) =>
  Object.fromEntries(Object.entries(errors).filter(([, problem]) => problem)) as T
const byId = <T extends object>(rows: { id: number; errors: T }[]) => {
  const bad = rows.map((r) => [r.id, clean(r.errors)] as const).filter(([, e]) => Object.keys(e).length)
  return bad.length ? (Object.fromEntries(bad) as Record<number, T>) : undefined
}
const between = (text: string, max: number) => {
  const n = parseNumber(text)
  return n !== null && n >= 0 && n <= max
}

/** What's wrong with an amount that may be left empty. */
export const amountError = (text: string) =>
  Number.isNaN(parseNumber(text)) ? 'Enter an amount, like 500' : undefined

/** Items picked without saying how many, by id. */
export function itemErrors(picked: Quantities): Record<string, string> | undefined {
  const missing = Object.keys(picked).filter((id) => !Number(picked[id]))
  return missing.length ? Object.fromEntries(missing.map((id) => [id, 'Enter how many'])) : undefined
}

/** The most for one allowance. Undefined for a type that is no longer offered. */
export const allowanceMax = (type: string, { allowances }: Pick<ProposalCatalog, 'allowances'>) =>
  allowances.find((a) => a.type === type)?.max

function allowanceError(row: AllowanceRow, catalog: Pick<ProposalCatalog, 'allowances'>) {
  const amount = parseNumber(row.amount)
  if (!amount) return 'Enter an amount, like 500'
  const max = allowanceMax(row.type, catalog)
  return max !== undefined && amount > max ? `The most is ${formatCurrency(max)}` : undefined
}

/** What to fix before saving. Empty when all is well. */
export function proposalErrors(
  v: ProposalForm,
  catalog: Pick<ProposalCatalog, 'allowances'>,
): ProposalErrors {
  const hasArrays = v.arrays.length > 0
  return clean<ProposalErrors>({
    customer: v.kind === 'service' && !v.customer ? 'Pick one' : undefined,
    panelMaker: hasArrays && !v.panelMaker ? 'Pick a manufacturer' : undefined,
    inverterMaker: hasArrays && !v.inverterMaker ? 'Pick a manufacturer' : undefined,
    arrays: byId(
      v.arrays.map((row) => ({
        id: row.id,
        errors: {
          assembly: row.assembly ? undefined : 'Pick an assembly',
          installType: row.installType ? undefined : 'Pick an install type',
          azimuth: between(row.azimuth, 360) ? undefined : 'Enter 0 to 360',
          pitch: between(row.pitch, 90) ? undefined : 'Enter 0 to 90',
          qty: Number(row.qty) > 0 ? undefined : 'Enter how many panels',
        },
      })),
    ),
    allowances: byId(
      v.allowances.map((row) => ({
        id: row.id,
        errors: {
          type: row.type ? undefined : 'Pick an allowance',
          amount: allowanceError(row, catalog),
        },
      })),
    ),
    items: itemErrors({ ...v.batteries, ...v.adders, ...v.mainService }),
    ...Object.fromEntries(amounts.map((a) => [a, amountError(v[a])])),
  })
}

const quantities = (picked: Quantities) =>
  Object.entries(picked)
    .map(([id, qty]) => ({ id, qty: Number(qty) }))
    .filter((i) => i.qty > 0)

/** The form's answers as they are saved. Call once there are no errors. */
export function proposalFromForm(v: ProposalForm, inverterModel: string): NewProposal {
  const amount = (a: Amount) => parseNumber(v[a])
  return {
    proposalName: v.proposalName.trim(),
    kind: v.kind,
    existingCustomer: v.kind === 'service' ? v.customer === 'existing' : null,
    panelMaker: v.panelMaker,
    panelModel: v.panelModel,
    inverterMaker: v.inverterMaker,
    inverterModel,
    autoInverter: v.autoInverter,
    arrays: v.arrays.map((row) => ({
      assembly: row.assembly,
      installType: row.installType,
      azimuth: Number(row.azimuth),
      pitch: Number(row.pitch),
      qty: Number(row.qty),
      orientation: row.orientation,
      losses: row.losses,
    })),
    batteries: quantities(v.batteries),
    adders: quantities(v.adders),
    mainService: quantities(v.mainService),
    mainServicePanel: v.mainServicePanel,
    commissionPerWatt: amount('perWatt'),
    commissionLumpSum: amount('lumpSum'),
    allowances: v.allowances.map((row) => ({ type: row.type, amount: parseNumber(row.amount) ?? 0 })),
    downPayment: amount('downPayment'),
    consultantDiscount: amount('consultantDiscount'),
    dealerDiscount: amount('dealerDiscount'),
    rebateCode: v.rebateCode || null,
    show: v.show,
    extendedWarranties: Object.fromEntries(
      ['roof', 'workmanship', ...Object.keys(v.batteries)]
        .filter((id) => id in v.extendedWarranties)
        .map((id) => [id, v.extendedWarranties[id]]),
    ),
    designImage: v.designImage,
    designLocation: v.designLocation,
  }
}
