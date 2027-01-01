import Box from '@mui/material/Box'
import MenuItem from '@mui/material/MenuItem'
import MuiTextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { PlainTable } from '../../components/data'
import { formatCurrency } from '../../lib/format'
import { layout, radius, size, textStyle } from '../../theme'
import type { ProposalForm } from './newProposal'
import { useCardsOrTable, ViewSwitch } from './ViewSwitch'
import { warrantyTypeName, type Warranty } from './warranties'

const titles = { equipment: 'Equipment Warranty', installer: 'Installer Warranty' } as const

export interface WarrantyListProps {
  /** Shows only one of the two lists, in a window. */
  only?: Warranty['group']
  warranties: Warranty[]
  form: ProposalForm
  onChange: (update: Partial<ProposalForm>) => void
  hideCosts: boolean
}

/**
 * The warranty on each part, to change: a card for each, or a table with one line for each. Anything but the
 * standard one asks for how many years, which sets its cost.
 */
export function WarrantyList({ only, warranties, form, onChange, hideCosts }: WarrantyListProps) {
  const setYears = (id: string, years: number | null) => {
    const { [id]: _, ...others } = form.extendedWarranties
    onChange({ extendedWarranties: years === null ? others : { ...others, [id]: years } })
  }
  const list = (
    w: Warranty,
    label: string,
    value: string,
    options: [value: string, label: string][],
    pick: (value: string) => void,
  ) => (
    <MuiTextField
      select
      size="small"
      fullWidth
      value={value}
      onChange={(event) => pick(event.target.value)}
      slotProps={{ select: { SelectDisplayProps: { 'aria-label': `${label} of ${nameOf(w)}` } } }}
      sx={{ minWidth: size.priceField }}
    >
      {options.map(([option, name]) => (
        <MenuItem key={option} value={option}>
          {name}
        </MenuItem>
      ))}
    </MuiTextField>
  )
  const type = (w: Warranty) =>
    w.terms.extended.length
      ? list(
          w,
          'Type',
          w.extended ? 'extended' : 'standard',
          [
            ['standard', warrantyTypeName(w.group, false)],
            ['extended', warrantyTypeName(w.group, true)],
          ],
          (picked) => setYears(w.id, picked === 'extended' ? w.terms.extended[0].years : null),
        )
      : warrantyTypeName(w.group, false)
  const years = (w: Warranty) =>
    w.extended
      ? list(
          w,
          'Years',
          String(w.years),
          w.terms.extended.map((t) => [String(t.years), `${t.years} years`]),
          (picked) => setYears(w.id, Number(picked)),
        )
      : `${w.years} years`

  return <WarrantyRows only={only} warranties={warranties} type={type} years={years} hideCosts={hideCosts} />
}

type WarrantyRow = Pick<Warranty, 'id' | 'group' | 'covers' | 'itemName' | 'cost'>
const nameOf = (w: WarrantyRow) => (w.itemName ? `${w.covers}: ${w.itemName}` : w.covers)

export interface WarrantyRowsProps<W extends WarrantyRow> extends Pick<
  WarrantyListProps,
  'only' | 'hideCosts'
> {
  warranties: W[]
  /** What each says for its type and years: a list to pick from, or words to read. */
  type: (warranty: W) => ReactNode
  years: (warranty: W) => ReactNode
}

/** The equipment's warranties, then the installer's, as cards or tables. */
export function WarrantyRows<W extends WarrantyRow>({
  only,
  warranties,
  type,
  years,
  hideCosts,
}: WarrantyRowsProps<W>) {
  const [view, setView] = useCardsOrTable('warranty', 'table')
  // A window is too narrow for the table.
  const asTable = view === 'table' && !only
  const shown = warranties.filter((w) => !only || w.group === only)
  const total = formatCurrency(shown.reduce((sum, w) => sum + w.cost, 0))
  const cost = (w: W) => formatCurrency(w.cost)

  const groups = (only ? [only] : (['equipment', 'installer'] as const)).map((group) => {
    const rows = shown.filter((w) => w.group === group)
    return (
      <Box key={group} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          {!only && <Typography variant="h3">{titles[group]}</Typography>}
          {!only && group === 'equipment' && (
            <ViewSwitch label="Show warranties as" value={view} onChange={setView} />
          )}
        </Box>
        {rows.length === 0 ? (
          <Typography color="textSecondary">
            Equipment warranties show here once there is equipment.
          </Typography>
        ) : asTable ? (
          <PlainTable
            label={titles[group]}
            rows={rows}
            getRowId={(w) => w.id}
            emptyText=""
            // The same widths in both, so the two tables line up.
            columns={[
              { label: 'Description', width: '34%', render: nameOf },
              { label: 'Type', width: '30%', render: type },
              { label: 'Years', width: '20%', render: years },
              ...(hideCosts
                ? []
                : [
                    {
                      label: 'Net Cost',
                      width: '16%' as const,
                      align: 'right' as const,
                      noWrap: true,
                      render: cost,
                    },
                  ]),
            ]}
          />
        ) : (
          <Box
            component="ul"
            aria-label={titles[group]}
            sx={{
              listStyle: 'none',
              m: 0,
              p: 0,
              display: 'grid',
              gap: 1.5,
              gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${layout.itemCardMinWidth}px), 1fr))`,
            }}
          >
            {rows.map((w) => (
              <Box
                key={w.id}
                component="li"
                sx={{
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: `${radius.card}px`,
                  p: 1.5,
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr)',
                  gridTemplateRows: 'auto auto auto 1fr',
                  gap: 1.5,
                }}
              >
                <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                  <Box sx={textStyle.label}>{w.covers}</Box>
                  {w.itemName && (
                    <Typography variant="body2" color="textSecondary">
                      {w.itemName}
                    </Typography>
                  )}
                </Box>
                <Box sx={{ typography: 'body2' }}>{type(w)}</Box>
                <Box sx={{ typography: 'body2' }}>{years(w)}</Box>
                {!hideCosts && (
                  <Box
                    sx={{
                      // Level with the cards beside it, whatever they have above it.
                      alignSelf: 'end',
                      borderTop: 1,
                      borderColor: 'divider',
                      pt: 1.5,
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 1,
                    }}
                  >
                    <Typography variant="body2" color="textSecondary">
                      Net Cost
                    </Typography>
                    <Box sx={{ ...textStyle.label, textAlign: 'right' }}>{cost(w)}</Box>
                  </Box>
                )}
              </Box>
            ))}
          </Box>
        )}
      </Box>
    )
  })

  return (
    <>
      {groups}
      {!hideCosts && shown.length > 0 && (
        <Typography variant="subtitle2" sx={{ textAlign: 'right' }}>
          Total Net Cost {total}
        </Typography>
      )}
    </>
  )
}
