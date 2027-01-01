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
import { fontSize, layout, radius, size, textStyle } from '../../theme'
import { installTypes } from '../sites/installTypes'
import type { ArrayRow, RowErrors } from './newProposal'
import type { arrayTotals } from './proposalTotals'
import { useCardsOrTable, ViewSwitch } from './ViewSwitch'

type Totals = ReturnType<typeof arrayTotals>

export interface ArrayListProps {
  arrays: ArrayRow[]
  /** Under the heading, e.g. how many panels to aim for. */
  note?: string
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

interface Row extends Omit<ArrayListProps, 'arrays' | 'note' | 'totals' | 'errors'> {
  name: string
  row: ArrayRow
  total: Totals
  error: RowErrors
}

const numbers = [
  { field: 'azimuth', label: 'Azimuth (°)', digits: 3 },
  { field: 'pitch', label: 'Pitch (°)', digits: 2 },
  { field: 'qty', label: 'Qty', digits: 6 },
] as const
type NumberField = (typeof numbers)[number]

const digitsOf = (text: string, most: number) => text.replace(/\D/g, '').slice(0, most)
const fieldsOnOneLine = `@container (min-width: ${layout.proposalTwoColumns}px)`
const allOnOneLine = `@container (min-width: ${layout.arrayOneLine}px)`

/** A proposal's arrays, to change: a card for each, or a table with one line for each. */
export function ArrayList({ arrays, note, totals, errors, ...rest }: ArrayListProps) {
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
        <div>
          <Typography variant="h3">Arrays</Typography>
          {note && (
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
              {note}
            </Typography>
          )}
        </div>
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
    ['kW (DC)', formatNumber(total.kw)],
    ['kWh', formatNumber(total.kwh)],
    ...(hideCosts ? [] : [['Net Cost', formatCurrency(total.cost)]]),
  ]
  return (
    <Box
      role="group"
      aria-label={name}
      sx={{ border: 1, borderColor: 'divider', borderRadius: `${radius.card}px`, p: 1.5 }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
          mb: 1.5,
        }}
      >
        <Box sx={{ ...textStyle.label, flex: '1 1 auto', whiteSpace: 'nowrap' }}>{name}</Box>
        <TurnPanels name={name} row={row} onChange={onChange} labeled />
        <Button
          size="small"
          variant="outlined"
          startIcon={<CalculateOutlined />}
          onClick={() => actions.onLoss(row.id)}
          aria-label={`System Loss for ${name}`}
        >
          System Loss
        </Button>
        <Button
          size="small"
          variant="outlined"
          startIcon={<ContentCopyOutlined />}
          onClick={() => actions.onCopy(row.id)}
          aria-label={`Copy ${name}`}
        >
          Copy
        </Button>
        <Button
          size="small"
          variant="outlined"
          startIcon={<DeleteOutlined />}
          onClick={() => actions.onRemove(row.id)}
          aria-label={`Remove ${name}`}
        >
          Remove
        </Button>
      </Box>
      <Box sx={{ [allOnOneLine]: { display: 'flex', gap: 3 } }}>
        <Box
          sx={{
            flex: 1,
            display: 'grid',
            alignItems: 'start',
            columnGap: 1,
            rowGap: 1.5,
            // On a phone the two lists get a line each, over the three numbers, two or three to a line.
            gridTemplateColumns: `repeat(auto-fit, minmax(max(${size.arrayNumberLabeled}px, 30%), 1fr))`,
            '& > :nth-of-type(-n + 2)': { gridColumn: '1 / -1' },
            [fieldsOnOneLine]: {
              gridTemplateColumns: `minmax(0, 5fr) minmax(0, 4fr) repeat(3, ${size.arrayNumberLabeled}px)`,
              '& > :nth-of-type(-n + 2)': { gridColumn: 'auto' },
            },
          }}
        >
          <SelectField
            label="Assembly Description"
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
            mt: 1.5,
            display: 'flex',
            flexWrap: 'wrap',
            rowGap: 1,
            columnGap: { xs: 1.5, sm: 3 },
            typography: 'body2',
            '& > div': { display: 'flex', flexDirection: 'column' },
            [fieldsOnOneLine]: { '& > div': { flexDirection: 'row', gap: 0.75 } },
            // Like the fields before them: the name over the value, in line with what's typed.
            [allOnOneLine]: {
              mt: 0,
              '& > div': { flexDirection: 'column', gap: 0.5 },
              '& dt': { typography: 'subtitle2', color: 'text.primary' },
              '& dd': { display: 'flex', alignItems: 'center', minHeight: size.input },
            },
          }}
        >
          {figures.map(([label, value]) => (
            <div key={label}>
              <Box component="dt" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                {label}
              </Box>
              <Box component="dd" sx={{ m: 0, fontWeight: 600, whiteSpace: 'nowrap' }}>
                {value}
              </Box>
            </div>
          ))}
        </Box>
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
      fullWidth
      sx={{ ...cellSx, minWidth: size.arrayNumber, contain: 'inline-size' }}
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
          label: 'Assembly Description',
          // The fields share all the room the figures and icons don't need.
          width: '28%',
          render: (r) => list(r, 'assembly', 'Assembly Description', r.assemblies, size.arrayAssembly),
          total: 'Subtotal',
        },
        {
          label: 'Install Type',
          width: '22%',
          render: (r) => list(r, 'installType', 'Install Type', installTypes, size.arrayInstallType),
        },
        ...numbers.map((n) => ({
          // The full name, with its unit, is on the field.
          label: n.label.replace(' (°)', ''),
          width: '10%' as const,
          render: (r: Row): ReactNode => number(r, n),
          total: n.field === 'qty' ? formatNumber(sum('qty')) : undefined,
        })),
        {
          label: 'kW (DC)',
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
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', '& .MuiIconButton-root': { p: 0.5 } }}>
              <TurnPanels name={name} row={row} onChange={r.onChange} />
              <Tooltip title="System Loss">
                <IconButton
                  size="small"
                  aria-label={`System Loss for ${name}`}
                  onClick={() => onLoss(row.id)}
                >
                  <CalculateOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Copy">
                <IconButton size="small" aria-label={`Copy ${name}`} onClick={() => r.onCopy(row.id)}>
                  <ContentCopyOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Remove">
                <IconButton size="small" aria-label={`Remove ${name}`} onClick={() => r.onRemove(row.id)}>
                  <DeleteOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          ),
        },
      ]}
    />
  )
}

/** Says which way the panels are turned, as the live portal does: a little panel with a P or an L. A click turns them. */
function TurnPanels({
  name,
  row,
  onChange,
  labeled,
}: Pick<Row, 'name' | 'row' | 'onChange'> & {
  /** A button that says it in words too. */
  labeled?: boolean
}) {
  const { orientation } = row
  const landscape = orientation === 'Landscape'
  const other = landscape ? 'Portrait' : 'Landscape'
  const action = {
    size: 'small',
    'aria-label': `Orientation of ${name}: ${orientation}. Change to ${other}`,
    onClick: () => onChange(row.id, { orientation: other }),
  } as const
  const icon = <PanelTurned orientation={orientation} />
  return (
    <Tooltip title={`Orientation: ${orientation}. Click for ${other}.`}>
      {labeled ? (
        <Button variant="outlined" startIcon={icon} {...action}>
          {orientation}
        </Button>
      ) : (
        <IconButton {...action}>{icon}</IconButton>
      )}
    </Tooltip>
  )
}

/** The live portal's little panel, upright with a P or on its side with an L. */
export function PanelTurned({ orientation }: Pick<ArrayRow, 'orientation'>) {
  const landscape = orientation === 'Landscape'
  return (
    // As big as the icons beside it, either way it's turned.
    <Box
      component="span"
      sx={{
        width: size.orientationLong,
        height: size.orientationLong,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <Box
        component="span"
        sx={{
          width: landscape ? size.orientationLong : size.orientationShort,
          height: landscape ? size.orientationShort : size.orientationLong,
          display: 'grid',
          placeItems: 'center',
          borderRadius: 0.25,
          bgcolor: 'secondary.main',
          color: 'secondary.contrastText',
          fontSize: fontSize.badge,
          fontWeight: 600,
          lineHeight: 1,
        }}
      >
        {orientation[0]}
      </Box>
    </Box>
  )
}

/** With `contain`, a field is as wide as its column, whatever it says. So the table fits the card, and fills it. */
const cellSx = {
  '& .MuiInputBase-input': { px: 1, typography: 'body2' },
  '& .MuiFormHelperText-root': { mx: 0, whiteSpace: 'normal' },
} as const
