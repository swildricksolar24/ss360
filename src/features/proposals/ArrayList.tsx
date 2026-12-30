import CalculateOutlined from '@mui/icons-material/CalculateOutlined'
import ContentCopyOutlined from '@mui/icons-material/ContentCopyOutlined'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import MuiTextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { PlainTable } from '../../components/data'
import { SelectField, TextField } from '../../components/form'
import { formatCurrency, formatNumber } from '../../lib/format'
import { layout, radius, size, textStyle } from '../../theme'
import { installTypes } from '../sites/installTypes'
import type { ArrayRow, RowErrors } from './newProposal'
import type { arrayTotals } from './proposalTotals'
import { useCardsOrTable, ViewSwitch } from './ViewSwitch'

type Totals = ReturnType<typeof arrayTotals>

export interface ArrayListProps {
  arrays: ArrayRow[]
  /** What each one comes to, in the same order. */
  totals: Totals[]
  errors?: Record<number, RowErrors>
  assemblies: string[]
  hideCosts: boolean
  onChange: (id: number, update: Partial<ArrayRow>) => void
  onLoss: (id: number) => void
  onCopy: (id: number) => void
  onRemove: (id: number) => void
}

interface Row extends Omit<ArrayListProps, 'arrays' | 'totals' | 'errors'> {
  name: string
  row: ArrayRow
  total: Totals
  error: RowErrors
}

const numbers = [
  { field: 'qty', label: 'Qty', digits: 6 },
  { field: 'azimuth', label: 'Azimuth (°)', digits: 3 },
  { field: 'pitch', label: 'Pitch (°)', digits: 2 },
] as const
type NumberField = (typeof numbers)[number]

const digitsOf = (text: string, most: number) => text.replace(/\D/g, '').slice(0, most)
const oneLine = `@container (min-width: ${layout.proposalTwoColumns}px)`

/** A proposal's arrays, to change: a card for each, or a table with one line for each. */
export function ArrayList({ arrays, totals, errors, ...rest }: ArrayListProps) {
  const [view, setView] = useCardsOrTable('arrays')
  const rows = arrays.map((row, i): Row => ({
    ...rest,
    row,
    name: `Array ${i + 1}`,
    total: totals[i],
    error: errors?.[row.id] ?? {},
  }))
  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography variant="h3">Arrays</Typography>
        <ViewSwitch label="Show arrays as" value={view} onChange={setView} />
      </Box>
      {view === 'table' ? (
        <ArrayTable rows={rows} hideCosts={rest.hideCosts} />
      ) : (
        rows.map((row) => <ArrayCard key={row.row.id} {...row} />)
      )}
    </>
  )
}

function ArrayCard({ name, row, total, error, assemblies, hideCosts, onChange, ...actions }: Row) {
  const figures = [
    ['System Size', `${formatNumber(total.kw)} kW`],
    ['Production', `${formatNumber(total.kwh)} kWh`],
    ...(hideCosts ? [] : [['Net Cost', formatCurrency(total.cost)]]),
  ]
  return (
    <Box
      role="group"
      aria-label={name}
      sx={{ border: 1, borderColor: 'divider', borderRadius: `${radius.card}px`, p: 2 }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
        <Box sx={{ ...textStyle.label, flex: 1, whiteSpace: 'nowrap' }}>{name}</Box>
        <Button
          size="small"
          variant="outlined"
          startIcon={<CalculateOutlined />}
          onClick={() => actions.onLoss(row.id)}
          aria-label={`System Loss for ${name}`}
          sx={{ mr: 0.5 }}
        >
          System Loss
        </Button>
        <CopyAndRemove name={name} id={row.id} {...actions} />
      </Box>
      <Box
        sx={{
          display: 'grid',
          alignItems: 'start',
          columnGap: 1.5,
          rowGap: 2,
          // On a phone the two lists get a line each, over the three numbers.
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          '& > :nth-of-type(-n + 2)': { gridColumn: '1 / -1' },
          [oneLine]: {
            gridTemplateColumns: `minmax(0, 4fr) minmax(0, 3fr) repeat(3, ${size.arrayNumberLabeled}px)`,
            '& > :nth-of-type(-n + 2)': { gridColumn: 'auto' },
          },
        }}
      >
        <SelectField
          label="Description (Assembly)"
          required
          options={assemblies.map((a) => ({ value: a, label: a }))}
          value={row.assembly}
          onChange={(assembly) => onChange(row.id, { assembly })}
          error={error.assembly}
        />
        <SelectField
          label="Install Type"
          required
          options={installTypes.map((t) => ({ value: t, label: t }))}
          value={row.installType}
          onChange={(installType) => onChange(row.id, { installType })}
          error={error.installType}
        />
        {numbers.map(({ field, label, digits }) => (
          <TextField
            key={field}
            label={label}
            required
            value={row[field]}
            onChange={(event) => onChange(row.id, { [field]: digitsOf(event.target.value, digits) })}
            error={error[field]}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          />
        ))}
      </Box>
      <Box
        component="dl"
        aria-label={`Totals of ${name}`}
        sx={{
          m: 0,
          mt: 2,
          display: 'flex',
          columnGap: { xs: 2, sm: 3 },
          typography: 'body2',
          '& > div': { display: 'flex', flexDirection: 'column' },
          [oneLine]: { '& > div': { flexDirection: 'row', gap: 0.75 } },
        }}
      >
        {figures.map(([label, value]) => (
          <div key={label}>
            <Box component="dt" sx={{ color: 'text.secondary' }}>
              {label}
            </Box>
            <Box component="dd" sx={{ m: 0, fontWeight: 600, whiteSpace: 'nowrap' }}>
              {value}
            </Box>
          </div>
        ))}
      </Box>
    </Box>
  )
}

/** Everything about an array on one line. Too narrow a card scrolls it sideways. */
function ArrayTable({ rows, hideCosts }: { rows: Row[]; hideCosts: boolean }) {
  const sum = (part: keyof Totals) => rows.reduce((n, r) => n + r.total[part], 0)
  const list = (
    { name, row, error, onChange }: Row,
    field: 'assembly' | 'installType',
    label: string,
    options: readonly string[],
    minWidth: number,
  ) => (
    <MuiTextField
      select
      size="small"
      title={row[field]}
      value={row[field]}
      onChange={(event) => onChange(row.id, { [field]: event.target.value })}
      error={Boolean(error[field])}
      helperText={error[field]}
      slotProps={{ select: { SelectDisplayProps: { 'aria-label': `${label} of ${name}` } } }}
      fullWidth
      // As wide as its column, whatever it says, so the table fits the card.
      sx={{ ...cellSx, minWidth, contain: 'inline-size' }}
    >
      {options.map((o) => (
        <MenuItem key={o} value={o}>
          {o}
        </MenuItem>
      ))}
    </MuiTextField>
  )
  const number = ({ name, row, error, onChange }: Row, { field, label, digits }: NumberField) => (
    <MuiTextField
      size="small"
      value={row[field]}
      onChange={(event) => onChange(row.id, { [field]: digitsOf(event.target.value, digits) })}
      error={Boolean(error[field])}
      helperText={error[field]}
      slotProps={{ htmlInput: { 'aria-label': `${label} of ${name}`, inputMode: 'numeric' } }}
      sx={{ ...cellSx, width: size.arrayNumber }}
    />
  )
  return (
    <PlainTable
      label="Arrays"
      rows={rows}
      getRowId={({ row }) => String(row.id)}
      emptyText=""
      tight
      columns={[
        { label: '#', render: (r) => r.name.replace('Array ', '') },
        {
          label: 'Description',
          render: (r) => list(r, 'assembly', 'Description (Assembly)', r.assemblies, size.arrayAssembly),
          total: 'Subtotal',
        },
        {
          label: 'Install Type',
          render: (r) => list(r, 'installType', 'Install Type', installTypes, size.arrayInstallType),
        },
        ...numbers.map((n) => ({
          // The full name, with its unit, is on the field.
          label: n.label.replace(' (°)', ''),
          render: (r: Row): ReactNode => number(r, n),
          total: n.field === 'qty' ? formatNumber(sum('qty')) : undefined,
        })),
        {
          label: 'kW',
          align: 'right',
          noWrap: true,
          render: (r) => formatNumber(r.total.kw),
          total: formatNumber(Math.round(sum('kw') * 100) / 100),
        },
        {
          label: 'kWh',
          align: 'right',
          noWrap: true,
          render: (r) => formatNumber(r.total.kwh),
          total: formatNumber(sum('kwh')),
        },
        ...(hideCosts
          ? []
          : [
              {
                label: 'Net Cost',
                align: 'right' as const,
                noWrap: true,
                render: (r: Row) => formatCurrency(r.total.cost),
                total: formatCurrency(sum('cost')),
              },
            ]),
        {
          label: 'Actions',
          align: 'right',
          noWrap: true,
          render: ({ name, row, onLoss, ...r }) => (
            <>
              <Tooltip title="System Loss">
                <IconButton
                  size="small"
                  aria-label={`System Loss for ${name}`}
                  onClick={() => onLoss(row.id)}
                >
                  <CalculateOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
              <CopyAndRemove name={name} id={row.id} onCopy={r.onCopy} onRemove={r.onRemove} />
            </>
          ),
        },
      ]}
    />
  )
}

function CopyAndRemove(props: { name: string; id: number } & Pick<ArrayListProps, 'onCopy' | 'onRemove'>) {
  const { name, id } = props
  return (
    <>
      <Tooltip title="Copy">
        <IconButton size="small" aria-label={`Copy ${name}`} onClick={() => props.onCopy(id)}>
          <ContentCopyOutlined fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="Remove">
        <IconButton size="small" aria-label={`Remove ${name}`} onClick={() => props.onRemove(id)}>
          <DeleteOutlined fontSize="small" />
        </IconButton>
      </Tooltip>
    </>
  )
}

const cellSx = {
  '& .MuiInputBase-input': { px: 1, typography: 'body2' },
  '& .MuiFormHelperText-root': { mx: 0, whiteSpace: 'normal' },
} as const
