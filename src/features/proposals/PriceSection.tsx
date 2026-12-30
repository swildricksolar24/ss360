import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { ProposalCatalog } from '../../api/types'
import { FieldGrid, SelectField, TextField } from '../../components/form'
import { ListRow, RowList } from '../../components/data'
import { formatCurrency } from '../../lib/format'
import { parseNumber } from '../../lib/parseNumber'
import {
  allowanceMax,
  nextId,
  type AllowanceRow,
  type Amount,
  type ProposalErrors,
  type ProposalForm,
} from './newProposal'
import type { ProposalTotals } from './proposalTotals'
import { ProposalSection } from './ProposalSection'

export type PriceGroup = 'commission' | 'allowances' | 'payment'

/** The card's title when it's the only part. The window's own title says the rest. */
const onlyTitles: Record<PriceGroup, string> = {
  commission: 'Per watt or lump sum',
  allowances: 'Types and amounts',
  payment: 'Amounts',
}

export interface PriceSectionProps {
  /** Shows only one part of it, in a window. */
  only?: PriceGroup
  form: ProposalForm
  onChange: (update: Partial<ProposalForm>) => void
  errors: ProposalErrors
  catalog: ProposalCatalog
  totals: ProposalTotals
  hideCosts: boolean
  /** Commission starts hidden, in case the customer is looking on. */
  commissionShown: boolean
  /** Left out when it always shows. */
  onShowCommission?: (shown: boolean) => void
  onPriceAdjustment: () => void
}

/** The live builder's tabs 5 to 9: commission, allowances, down payment, discounts and rebate. */
export function PriceSection(props: PriceSectionProps) {
  const { form, onChange, errors, catalog, totals, commissionShown, onShowCommission } = props
  const { allowances } = form
  const has = (group: PriceGroup) => !props.only || props.only === group
  const watts = totals.kw * 1000

  const amount = (field: Amount, label: string, hint?: string) => (
    <TextField
      label={label}
      value={form[field]}
      onChange={(event) => onChange({ [field]: event.target.value })}
      error={errors[field]}
      helperText={hint}
      slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 12 } }}
    />
  )
  const discount = (field: 'consultantDiscount' | 'dealerDiscount', label: string) => {
    const typed = parseNumber(form[field])
    return amount(field, label, typed && watts ? `${formatCurrency(typed / watts)} per watt` : undefined)
  }
  const upTo = (type: string) => {
    const max = allowanceMax(type, catalog)
    return max === undefined ? undefined : `Up to ${formatCurrency(max)}`
  }
  const setAllowance = (id: number, update: Partial<AllowanceRow>) =>
    onChange({ allowances: allowances.map((a) => (a.id === id ? { ...a, ...update } : a)) })

  return (
    <ProposalSection
      part="price"
      title={props.only ? onlyTitles[props.only] : 'Price'}
      headingLevel={props.only ? 3 : 2}
    >
      {has('commission') && (
        <Group title={props.only ? undefined : 'Commission'}>
          {commissionShown ? (
            <>
              <FieldGrid columns={2}>
                {amount('perWatt', 'Commission Per Watt ($)')}
                {amount('lumpSum', 'Commission Lump Sum ($)')}
              </FieldGrid>
              <Typography variant="body2">
                Commission <b>{formatCurrency(totals.commission)}</b>
                {!props.hideCosts && (
                  <>
                    {' '}
                    · Equipment cost <b>{formatCurrency(totals.baseCost)}</b> · Base PPW{' '}
                    <b>{formatCurrency(totals.basePpw)}</b> · System PPW{' '}
                    <b>{formatCurrency(totals.systemPpw)}</b>
                  </>
                )}
              </Typography>
            </>
          ) : (
            <Typography color="textSecondary">Hidden, in case the customer can see your screen.</Typography>
          )}
          {onShowCommission && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => onShowCommission(!commissionShown)}
              sx={{ alignSelf: 'flex-start' }}
            >
              {commissionShown ? 'Hide Commission' : 'Show Commission'}
            </Button>
          )}
        </Group>
      )}

      {has('allowances') && (
        <Group title={props.only ? undefined : 'Allowances'}>
          {allowances.map((row, i) => (
            <Box
              key={row.id}
              role="group"
              aria-label={`Allowance ${i + 1}`}
              sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <FieldGrid columns={2}>
                  <SelectField
                    label="Allowance"
                    required
                    options={catalog.allowances.map(({ type }) => ({ value: type, label: type }))}
                    value={row.type}
                    onChange={(type) => setAllowance(row.id, { type })}
                    error={errors.allowances?.[row.id]?.type}
                  />
                  <TextField
                    label="Amount ($)"
                    required
                    value={row.amount}
                    onChange={(event) => setAllowance(row.id, { amount: event.target.value })}
                    error={errors.allowances?.[row.id]?.amount}
                    helperText={upTo(row.type)}
                    slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 12 } }}
                  />
                </FieldGrid>
              </Box>
              <IconButton
                aria-label={`Remove allowance ${i + 1}`}
                onClick={() => onChange({ allowances: allowances.filter((a) => a.id !== row.id) })}
                // Level with the inputs, below their labels.
                sx={{ mt: 3.5 }}
              >
                <DeleteOutlineIcon />
              </IconButton>
            </Box>
          ))}
          <Button
            size="small"
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() =>
              onChange({ allowances: [...allowances, { id: nextId(allowances), type: '', amount: '' }] })
            }
            sx={{ alignSelf: 'flex-start' }}
          >
            Add Allowance
          </Button>
        </Group>
      )}

      {has('payment') && (
        <Group title={props.only ? undefined : 'Payment and discounts'}>
          <FieldGrid columns={2}>
            {amount('downPayment', 'Down Payment ($)')}
            <SelectField
              label="Rebate"
              options={[
                { value: '', label: 'None' },
                ...catalog.rebates.map((r) => ({
                  value: r.code,
                  label: `${r.code} (${formatCurrency(r.amount)})`,
                })),
              ]}
              value={form.rebateCode}
              onChange={(rebateCode) => onChange({ rebateCode })}
              helperText="For NGOs, military personnel and veterans."
            />
            {discount('consultantDiscount', 'Energy Consultant Discount ($)')}
            {discount('dealerDiscount', 'Dealer Discount ($)')}
          </FieldGrid>
          <Button
            size="small"
            variant="outlined"
            onClick={props.onPriceAdjustment}
            sx={{ alignSelf: 'flex-start' }}
          >
            Request Price Adjustment
          </Button>
        </Group>
      )}

      {!props.only && (
        <Group title="Extra">
          <RowList label="Extra">
            {catalog.fees.map((fee) => (
              <ListRow
                key={fee.name}
                compact
                detail={fee.name}
                end={props.hideCosts ? '*****' : formatCurrency(fee.amount)}
              />
            ))}
          </RowList>
        </Group>
      )}
    </ProposalSection>
  )
}

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {title && <Typography variant="h3">{title}</Typography>}
      {children}
    </Box>
  )
}
