import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { PlainTable } from '../../components/data'
import type { ProposalBreakdown } from '../../api/types'
import { formatCurrency, formatNumber } from '../../lib/format'
import { layout, radius, textStyle } from '../../theme'
import { FactGrid } from '../orders/FactGrid'
import { PanelTurned } from './ArrayList'
import { formatLoss } from './systemLoss'
import { useCardsOrTable, ViewSwitch } from './ViewSwitch'

type SavedArray = ProposalBreakdown['arrays'][number]
type Row = SavedArray & { number: number }

const sum = (rows: Row[], amount: (row: Row) => number) => rows.reduce((total, r) => total + amount(r), 0)
const turned = (row: Row) => row.orientation ?? 'Portrait'

/** The arrays of a proposal that can't change: the cards and table of ArrayList, to read. */
export function SavedArrays({ arrays, hideCosts }: { arrays: SavedArray[]; hideCosts: boolean }) {
  const [view, setView] = useCardsOrTable('arrays')
  const rows = arrays.map((a, i): Row => ({ ...a, number: i + 1 }))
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
        <ArrayTable rows={rows} hideCosts={hideCosts} />
      ) : (
        rows.map((row) => <ArrayCard key={row.number} row={row} hideCosts={hideCosts} />)
      )}
    </>
  )
}

function ArrayCard({ row, hideCosts }: { row: Row; hideCosts: boolean }) {
  const name = `Array ${row.number}`
  return (
    <Box
      role="group"
      aria-label={name}
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: `${radius.card}px`,
        p: 1.5,
        display: 'grid',
        gap: 1.5,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ ...textStyle.label, flex: 1 }}>{name}</Box>
        <PanelTurned orientation={turned(row)} />
        <Typography variant="body2">{turned(row)}</Typography>
      </Box>
      <FactGrid
        label={name}
        facts={[
          ['Assembly Description', row.assembly],
          ['Install Type', row.installType],
          ['Azimuth (°)', row.azimuth],
          ['Pitch (°)', row.pitch],
          ['Qty', row.qty],
          ['System Loss', formatLoss(row.losses)],
          ['kW (DC)', row.kw.toFixed(2)],
          ['kWh', formatNumber(row.kwh)],
          ...(hideCosts ? [] : [['Net Cost', formatCurrency(row.cost)] as [string, string]]),
        ]}
        columns={{
          [`@container (min-width: ${layout.proposalTwoColumns}px)`]: {
            gridTemplateColumns: `repeat(${hideCosts ? 4 : 5}, minmax(0, 1fr))`,
            '& > :first-of-type': { gridColumn: 'span 2' },
          },
        }}
      />
    </Box>
  )
}

/** Everything about an array on one line, as ArrayList has it. */
const ArrayTable = ({ rows, hideCosts }: { rows: Row[]; hideCosts: boolean }) => (
  <PlainTable
    label="Arrays"
    rows={rows}
    getRowId={(r) => String(r.number)}
    emptyText=""
    tight
    columns={[
      { label: '#', render: (r) => r.number },
      { label: 'Assembly Description', render: (r) => r.assembly, total: 'Subtotal' },
      { label: 'Install Type', render: (r) => r.installType },
      { label: 'Azimuth', align: 'right', render: (r) => `${r.azimuth}°` },
      { label: 'Pitch', align: 'right', render: (r) => `${r.pitch}°` },
      { label: 'Qty', align: 'right', render: (r) => r.qty, total: formatNumber(sum(rows, (r) => r.qty)) },
      { label: 'System Loss', align: 'right', noWrap: true, render: (r) => formatLoss(r.losses) },
      {
        label: 'kW (DC)',
        align: 'right',
        noWrap: true,
        render: (r) => r.kw.toFixed(2),
        total: sum(rows, (r) => r.kw).toFixed(2),
      },
      {
        label: 'kWh',
        align: 'right',
        noWrap: true,
        render: (r) => formatNumber(r.kwh),
        total: formatNumber(sum(rows, (r) => r.kwh)),
      },
      ...(hideCosts
        ? []
        : [
            {
              label: 'Net Cost',
              align: 'right' as const,
              noWrap: true,
              render: (r: Row) => formatCurrency(r.cost),
              total: formatCurrency(sum(rows, (r) => r.cost)),
            },
          ]),
      {
        label: 'Orientation',
        align: 'center',
        render: (r) => (
          <Box
            component="span"
            role="img"
            aria-label={turned(r)}
            title={turned(r)}
            sx={{ display: 'inline-grid', verticalAlign: 'middle' }}
          >
            <PanelTurned orientation={turned(r)} />
          </Box>
        ),
      },
    ]}
  />
)
