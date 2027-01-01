import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import MuiTextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ProposalCatalog, ProposalFee } from '../../api/types'
import { ActionsMenu, InfoTip, PlainTable } from '../../components/data'
import { SelectField, TextField } from '../../components/form'
import { formatCurrency } from '../../lib/format'
import { parseNumber } from '../../lib/parseNumber'
import { layout, radius, size, textStyle } from '../../theme'
import {
  allowanceMax,
  nextId,
  type AllowanceRow,
  type Amount,
  type ProposalErrors,
  type ProposalForm,
  priceTitle,
} from './newProposal'
import type { ProposalTotals } from './proposalTotals'
import { ProposalSection } from './ProposalSection'
import { useCardsOrTable, ViewSwitch, type CardsOrTable } from './ViewSwitch'

export type PriceGroup = 'allowances' | 'payment'

export interface PriceSectionProps {
  /** Shows only one part of it, in a window. */
  only?: PriceGroup
  form: ProposalForm
  onChange: (update: Partial<ProposalForm>) => void
  errors: ProposalErrors
  catalog: ProposalCatalog
  totals: Pick<ProposalTotals, 'kw'>
  hideCosts: boolean
}

type Single = Extract<Amount, 'downPayment' | 'consultantDiscount' | 'dealerDiscount'> | 'rebateCode'
const discounts = [
  { field: 'consultantDiscount', label: 'Energy Consultant' },
  { field: 'dealerDiscount', label: 'Dealer' },
] as const

/** One thing that changes the price. */
export interface PriceRow {
  id: string
  type: string
  /** Said to tell it from the others, e.g. "Allowance 1". */
  name: string
  /** Which one, when there's a choice. */
  pick?: {
    label: string
    options: { value: string; label: string }[]
    value: string
    error?: string
    onChange: (value: string) => void
  }
  /** In place of a choice, e.g. whose discount it is. */
  detail?: string
  /** The amount to type. */
  amount?: { value: string; error?: string; onChange: (value: string) => void }
  /** An amount that comes with the choice. */
  fixed?: string
  hint?: string
  /** Left out where it's only read. */
  onRemove?: () => void
}

/**
 * What changes the price: allowances, a down payment, discounts and a rebate. A button adds each one,
 * and what's added is listed under them, always open to change, as a table or cards. The commission has a
 * window of its own (CommissionDialog).
 */
export function PriceSection({
  only,
  form,
  onChange,
  errors,
  catalog,
  totals,
  hideCosts,
}: PriceSectionProps) {
  const { allowances } = form
  const watts = totals.kw * 1000
  const [view, setView] = useCardsOrTable('price', 'table')
  // Added, with nothing filled in yet. One with something in it shows whether or not it's here.
  const [added, setAdded] = useState<readonly Single[]>([])
  const [justAdded, setJustAdded] = useState('')
  const list = useRef<HTMLDivElement>(null)
  // On to the new one's first field.
  useEffect(() => {
    if (!justAdded) return
    list.current
      ?.querySelector<HTMLElement>(
        `[data-price="${justAdded}"] [role="combobox"], [data-price="${justAdded}"] input`,
      )
      ?.focus()
  }, [justAdded])

  const has = (field: Single) => form[field] !== '' || added.includes(field)
  const add = (field: Single) => {
    setAdded([...added, field])
    setJustAdded(field)
  }
  const change = (field: Single, value: string) => {
    // Emptied while typing, it stays until it's removed.
    if (!value && !added.includes(field)) setAdded([...added, field])
    onChange({ [field]: value })
  }
  const remove = (field: Single) => {
    setAdded(added.filter((f) => f !== field))
    setJustAdded('')
    onChange({ [field]: '' })
  }
  const setAllowance = (id: number, update: Partial<AllowanceRow>) =>
    onChange({ allowances: allowances.map((a) => (a.id === id ? { ...a, ...update } : a)) })
  const typed = (field: Exclude<Single, 'rebateCode'>) => ({
    value: form[field],
    error: errors[field],
    onChange: (value: string) => change(field, value),
  })

  const rebate = catalog.rebates.find((r) => r.code === form.rebateCode)
  const rows: PriceRow[] = [
    ...(only === 'payment'
      ? []
      : allowances.map((row, i): PriceRow => {
          const max = allowanceMax(row.type, catalog)
          return {
            id: `allowance-${row.id}`,
            type: 'Allowance',
            name: `Allowance ${i + 1}`,
            pick: {
              label: 'Type',
              options: catalog.allowances.map(({ type }) => ({ value: type, label: type })),
              value: row.type,
              error: errors.allowances?.[row.id]?.type,
              onChange: (type) => setAllowance(row.id, { type }),
            },
            amount: {
              value: row.amount,
              error: errors.allowances?.[row.id]?.amount,
              onChange: (amount) => setAllowance(row.id, { amount }),
            },
            hint: max === undefined ? undefined : `Up to ${formatCurrency(max)}`,
            onRemove: () => {
              setJustAdded('')
              onChange({ allowances: allowances.filter((a) => a.id !== row.id) })
            },
          }
        })),
    ...(only !== 'allowances' && has('downPayment')
      ? [
          {
            id: 'downPayment',
            type: 'Down Payment',
            name: 'Down Payment',
            amount: typed('downPayment'),
            onRemove: () => remove('downPayment'),
          },
        ]
      : []),
    ...discounts
      .filter(({ field }) => only !== 'allowances' && has(field))
      .map(({ field, label }) => {
        const off = parseNumber(form[field])
        return {
          id: field,
          type: 'Discount',
          name: `${label} Discount`,
          detail: label,
          amount: typed(field),
          hint: off && watts ? `${formatCurrency(off / watts)} per watt` : undefined,
          onRemove: () => remove(field),
        }
      }),
    ...(only !== 'allowances' && has('rebateCode')
      ? [
          {
            id: 'rebateCode',
            type: 'Rebate',
            name: 'Rebate',
            pick: {
              label: 'Code',
              options: catalog.rebates.map((r) => ({ value: r.code, label: r.code })),
              value: form.rebateCode,
              onChange: (code: string) => change('rebateCode', code),
            },
            fixed: rebate ? formatCurrency(rebate.amount) : '--',
            hint: 'For NGOs, military personnel and veterans.',
            onRemove: () => remove('rebateCode'),
          },
        ]
      : []),
  ]

  const addButton = (label: string, onClick: () => void, disabled = false) => (
    <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={onClick} disabled={disabled}>
      {label}
    </Button>
  )
  // A window is too narrow for the table.
  const asTable = view === 'table' && !only

  return (
    <ProposalSection
      part="price"
      title={only === 'allowances' ? 'Types and amounts' : only ? 'Amounts' : priceTitle}
      headingLevel={only ? 3 : 2}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        {only !== 'payment' &&
          addButton('Add Allowance', () => {
            const id = nextId(allowances)
            onChange({ allowances: [...allowances, { id, type: '', amount: '' }] })
            setJustAdded(`allowance-${id}`)
          })}
        {only !== 'allowances' && (
          <>
            {addButton('Add Down Payment', () => add('downPayment'), has('downPayment'))}
            <ActionsMenu
              label="Add Discount"
              size="small"
              startIcon={<AddIcon />}
              actions={discounts.map(({ field, label }) => ({
                label: `${label} Discount`,
                onSelect: () => add(field),
                disabled: has(field),
              }))}
            />
            {catalog.rebates.length > 0 &&
              addButton('Add Rebate', () => add('rebateCode'), has('rebateCode'))}
          </>
        )}
        {rows.length > 0 && !only && (
          <Box sx={{ ml: 'auto' }}>
            <ViewSwitch label={`Show ${priceTitle} as`} value={view} onChange={setView} />
          </Box>
        )}
      </Box>
      <div ref={list}>{rows.length > 0 && <PriceRows rows={rows} view={asTable ? 'table' : 'cards'} />}</div>
      {!only && <Fees fees={catalog.fees} hideCosts={hideCosts} />}
    </ProposalSection>
  )
}

/** What changes the price, one line or card for each. */
export const PriceRows = ({ rows, view }: { rows: PriceRow[]; view: CardsOrTable }) =>
  view === 'table' ? <PriceTable rows={rows} /> : <PriceCards rows={rows} />

/** The office's own fees, to read. */
export function Fees({ fees, hideCosts }: { fees: readonly ProposalFee[]; hideCosts: boolean }) {
  return (
    <Typography variant="body2" color="textSecondary">
      {fees.map((f) => `${f.name} ${hideCosts ? '*****' : formatCurrency(f.amount)}`).join(' · ')}{' '}
      <InfoTip label="About the fees">Set by the office. They are part of the system's cost.</InfoTip>
    </Typography>
  )
}

function RemoveButton({ name, onRemove }: Pick<PriceRow, 'name' | 'onRemove'>) {
  return (
    <Tooltip title="Remove">
      <IconButton size="small" aria-label={`Remove ${name}`} onClick={onRemove}>
        <DeleteOutlineIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  )
}

/** One line for each, with its fields in it. */
function PriceTable({ rows }: { rows: PriceRow[] }) {
  // Its first field takes the focus when it's new.
  const cell = (row: PriceRow, content: ReactNode) => (
    <Box data-price={row.id} sx={cellSx}>
      {content}
    </Box>
  )
  return (
    <PlainTable
      label={priceTitle}
      rows={rows}
      getRowId={(row) => row.id}
      emptyText=""
      columns={[
        { label: 'Type', noWrap: true, render: (row) => row.type },
        {
          label: 'Description',
          width: '55%',
          render: (row) =>
            row.pick
              ? cell(
                  row,
                  <MuiTextField
                    select
                    size="small"
                    fullWidth
                    value={row.pick.value}
                    onChange={(event) => row.pick!.onChange(event.target.value)}
                    error={Boolean(row.pick.error)}
                    helperText={row.pick.error ?? (row.amount ? undefined : row.hint)}
                    slotProps={{
                      select: { SelectDisplayProps: { 'aria-label': `Type of ${row.name}` } },
                    }}
                    sx={{ minWidth: size.priceField }}
                  >
                    {row.pick.options.map((o) => (
                      <MenuItem key={o.value} value={o.value}>
                        {o.label}
                      </MenuItem>
                    ))}
                  </MuiTextField>,
                )
              : (row.detail ?? '--'),
        },
        {
          label: 'Amount ($)',
          width: '45%',
          render: (row) =>
            row.amount
              ? cell(
                  row,
                  <MuiTextField
                    size="small"
                    fullWidth
                    value={row.amount.value}
                    onChange={(event) => row.amount!.onChange(event.target.value)}
                    error={Boolean(row.amount.error)}
                    helperText={row.amount.error ?? row.hint}
                    slotProps={{
                      htmlInput: {
                        'aria-label': `Amount of ${row.name}`,
                        inputMode: 'decimal',
                        maxLength: 12,
                      },
                    }}
                    sx={{ minWidth: size.priceField }}
                  />,
                )
              : row.fixed,
        },
        ...(rows.some((row) => row.onRemove)
          ? [
              {
                label: 'Actions',
                align: 'right' as const,
                render: (row: PriceRow) => <RemoveButton {...row} />,
              },
            ]
          : []),
      ]}
    />
  )
}

const cellSx = { '& .MuiFormHelperText-root': { mx: 0 } } as const

function PriceCards({ rows }: { rows: PriceRow[] }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 1.5,
        alignItems: 'start',
        gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${layout.itemCardMinWidth}px), 1fr))`,
      }}
    >
      {rows.map((row) => (
        <Box
          key={row.id}
          role="group"
          aria-label={row.name}
          data-price={row.id}
          sx={{
            border: 1,
            borderColor: 'divider',
            borderRadius: `${radius.card}px`,
            p: 1.5,
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            gap: 1.5,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            <Box sx={textStyle.label}>{row.detail ? row.name : row.type}</Box>
            {row.onRemove && <RemoveButton {...row} />}
          </Box>
          {row.pick && (
            <SelectField
              label={row.pick.label}
              required={row.type === 'Allowance'}
              options={row.pick.options}
              value={row.pick.value}
              onChange={row.pick.onChange}
              error={row.pick.error}
              helperText={row.amount ? undefined : row.hint}
            />
          )}
          {row.amount ? (
            <TextField
              label="Amount ($)"
              required={row.type === 'Allowance'}
              value={row.amount.value}
              onChange={(event) => row.amount!.onChange(event.target.value)}
              error={row.amount.error}
              helperText={row.hint}
              slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 12 } }}
            />
          ) : (
            <Typography variant="subtitle2">{row.fixed}</Typography>
          )}
        </Box>
      ))}
    </Box>
  )
}
